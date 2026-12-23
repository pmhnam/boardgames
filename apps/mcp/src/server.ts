import {
  GAME_DESCRIPTION_MAX_LENGTH,
  GAME_NAME_MAX_LENGTH,
  type AdminGameConfigDto,
  type AdminGameDto,
  type ConfigReplayImpactDto,
  type GameConfigDocumentDto,
  type GameConfigDto,
  type GameConfigSummaryDto,
  type Page,
  type PublishGameConfigRequest,
  type RestoreGameConfigRequest,
  type SetGameOrderRequest,
  type UpdateGameListingRequest,
  type ValidateGameConfigRequest,
} from '@bgp/shared-types';
import { McpServer, type CallToolResult } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { ApiRequestError, type AdminApi } from './admin-api.js';

const INSTRUCTIONS = `Manages the games of a board game platform, as its administrator. Changes are live at once for real players.
Start with list_games: every other tool takes a gameType from it.
How a game is offered (shown or hidden, order, name, description, bot stand-in) is edited in place with update_game and reorder_games.
A game's rules data (boards, decks, counts) is its config: versioned, never edited. To change it, read it with get_game_config, edit the whole document, check it with validate_game_config, then publish_game_config with the version you started from.`;

const gameType = z.string().min(1).describe('The game\'s id from list_games, e.g. "harmonies".');
const version = z.number().int().min(1);
const note = z.string().max(500).optional().describe('Why it is changed. Kept in the history.');
const config = z
  .record(z.string(), z.unknown())
  .describe('The complete config document, not only the fields that change.');
const expectedVersion = version.describe(
  'The version in force that the change starts from. Refused if a newer one has been published since.',
);

const READ = { readOnlyHint: true };
const EDIT = { readOnlyHint: false, destructiveHint: false, idempotentHint: true };
/** Takes the replays of finished matches with it. */
const PUBLISH = { readOnlyHint: false, destructiveHint: true, idempotentHint: false };

/** Runs a tool's request, handing a refusal back as something the model can read and act on. */
async function answer(work: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    return { content: [{ type: 'text', text: JSON.stringify(await work(), null, 2) }] };
  } catch (error) {
    const text =
      error instanceof ApiRequestError
        ? JSON.stringify(error.error)
        : `Could not reach the platform: ${error instanceof Error ? error.message : String(error)}`;
    return { isError: true, content: [{ type: 'text', text }] };
  }
}

export function createServer(api: AdminApi): McpServer {
  const server = new McpServer(
    { name: 'board-games-admin', version: '1.0.0' },
    { capabilities: { tools: {} }, instructions: INSTRUCTIONS },
  );
  const path = (type: string, rest = '') => `/admin/games/${encodeURIComponent(type)}${rest}`;

  server.registerTool(
    'list_games',
    {
      title: 'List games',
      description:
        'Every game in the order players see them: name, description, whether it is hidden, whether a bot may stand in for a player, and the config version in force. A null description means the web app shows its built-in line.',
      inputSchema: z.object({}),
      annotations: READ,
    },
    () => answer(() => api.request<AdminGameDto[]>('GET', '/admin/games')),
  );

  server.registerTool(
    'update_game',
    {
      title: 'Update how a game is offered',
      description:
        'Shows or hides a game, renames it, describes it, or turns its bot stand-in on or off. Only the fields given change. Rooms and matches already under way are not affected.',
      inputSchema: z.object({
        gameType,
        displayName: z
          .string()
          .min(1)
          .max(GAME_NAME_MAX_LENGTH)
          .nullable()
          .optional()
          .describe('The name players see, in every language. Null restores the original.'),
        descriptionVi: z
          .string()
          .min(1)
          .max(GAME_DESCRIPTION_MAX_LENGTH)
          .nullable()
          .optional()
          .describe('One line shown to players in Vietnamese. Null restores the original.'),
        descriptionEn: z
          .string()
          .min(1)
          .max(GAME_DESCRIPTION_MAX_LENGTH)
          .nullable()
          .optional()
          .describe('One line shown to players in English. Null restores the original.'),
        hidden: z.boolean().optional().describe('True: no new room can be opened for it.'),
        autoplayEnabled: z
          .boolean()
          .optional()
          .describe(
            'Whether a seated player may let a bot play for them. Refused for a game without bots; a few games with bots have no button for it, and there it changes nothing.',
          ),
      }),
      annotations: EDIT,
    },
    ({ gameType, descriptionVi, descriptionEn, ...rest }) =>
      answer(() => {
        const body: UpdateGameListingRequest = {
          ...rest,
          description: { vi: descriptionVi, en: descriptionEn },
        };
        return api.request<AdminGameDto>('PATCH', path(gameType), body);
      }),
  );

  server.registerTool(
    'reorder_games',
    {
      title: 'Reorder games',
      description:
        'Puts the games named first in the lobby, in the order given. Any left out follow in the order they already have. Returns the whole new list.',
      inputSchema: z.object({
        gameTypes: z.array(z.string().min(1)).min(1).describe('Ids from list_games, no repeats.'),
      }),
      annotations: EDIT,
    },
    ({ gameTypes }) =>
      answer(() => {
        const body: SetGameOrderRequest = { gameTypes };
        return api.request<AdminGameDto[]>('PUT', '/admin/games/order', body);
      }),
  );

  server.registerTool(
    'get_game_config',
    {
      title: 'Get a game config',
      description: "A game's config document: the version in force, or an earlier one by number.",
      inputSchema: z.object({ gameType, version: version.optional() }),
      annotations: READ,
    },
    ({ gameType, version }) =>
      answer(() =>
        version === undefined
          ? api.request<GameConfigDto>('GET', `/games/${encodeURIComponent(gameType)}/config`)
          : api.request<AdminGameConfigDto>('GET', path(gameType, `/configs/${version}`)),
      ),
  );

  server.registerTool(
    'get_default_game_config',
    {
      title: 'Get the default config',
      description: 'The config a game ships with. Reading it changes nothing.',
      inputSchema: z.object({ gameType }),
      annotations: READ,
    },
    ({ gameType }) =>
      answer(() => api.request<GameConfigDocumentDto>('GET', path(gameType, '/config-default'))),
  );

  server.registerTool(
    'list_game_config_versions',
    {
      title: 'List config versions',
      description: "A game's config history, newest first: who published each version and why.",
      inputSchema: z.object({
        gameType,
        limit: z.number().int().min(1).max(100).default(25),
        offset: z.number().int().min(0).default(0),
      }),
      annotations: READ,
    },
    ({ gameType, limit, offset }) =>
      answer(() =>
        api.request<Page<GameConfigSummaryDto>>(
          'GET',
          path(gameType, `/configs?limit=${limit}&offset=${offset}`),
        ),
      ),
  );

  server.registerTool(
    'validate_game_config',
    {
      title: 'Check a config',
      description:
        "Checks a config against the game's rules without publishing it. Returns the document as it would be stored, or what is wrong with it.",
      inputSchema: z.object({ gameType, config }),
      annotations: READ,
    },
    ({ gameType, config }) =>
      answer(() => {
        const body: ValidateGameConfigRequest = { config };
        return api.request<GameConfigDocumentDto>(
          'POST',
          path(gameType, '/configs/validate'),
          body,
        );
      }),
  );

  server.registerTool(
    'get_config_replay_impact',
    {
      title: 'Count replays a publish would end',
      description:
        'How many finished matches could no longer be replayed once a new config is published. Worth telling the user before publishing.',
      inputSchema: z.object({ gameType }),
      annotations: READ,
    },
    ({ gameType }) =>
      answer(() => api.request<ConfigReplayImpactDto>('GET', path(gameType, '/replay-impact'))),
  );

  server.registerTool(
    'publish_game_config',
    {
      title: 'Publish a config',
      description:
        'Publishes a config as the next version. Every match started from then on uses it; matches in progress keep theirs. Matches finished under the version in force can no longer be replayed.',
      inputSchema: z.object({ gameType, config, expectedVersion, note }),
      annotations: PUBLISH,
    },
    ({ gameType, ...body }) =>
      answer(() =>
        api.request<AdminGameConfigDto>(
          'POST',
          path(gameType, '/configs'),
          body satisfies PublishGameConfigRequest,
        ),
      ),
  );

  server.registerTool(
    'restore_game_config',
    {
      title: 'Restore an earlier config',
      description:
        'Publishes an earlier version again as the newest one. The history is kept. Ends replays as any publish does.',
      inputSchema: z.object({
        gameType,
        version: version.describe('The earlier version to bring back.'),
        expectedVersion,
        note,
      }),
      annotations: PUBLISH,
    },
    ({ gameType, version, ...body }) =>
      answer(() =>
        api.request<AdminGameConfigDto>(
          'POST',
          path(gameType, `/configs/${version}/restore`),
          body satisfies RestoreGameConfigRequest,
        ),
      ),
  );

  return server;
}
