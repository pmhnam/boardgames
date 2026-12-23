import { ErrorCodes } from '@bgp/shared-types';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { afterEach, describe, expect, it } from 'vitest';
import { AdminApi } from './admin-api.js';
import { createServer } from './server.js';
import { fakePlatform } from './testing/fake-platform.js';

const settings = { apiUrl: 'http://localhost:3000', username: 'Operator', password: 'secret' };

describe('the MCP server', () => {
  const closers: Array<() => Promise<void>> = [];
  afterEach(async () => {
    for (const close of closers.splice(0)) await close();
  });

  async function connect(reply: Parameters<typeof fakePlatform>[0] = () => ({ body: {} })) {
    const platform = fakePlatform(reply);
    const server = createServer(new AdminApi(settings, platform.fetch));
    const client = new Client({ name: 'test', version: '1.0.0' });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
    closers.push(() => client.close());
    return { client, platform };
  }

  it('says which tools only read, and which cannot be taken back', async () => {
    const { client } = await connect();
    const { tools } = await client.listTools();
    const named = (test: (tool: (typeof tools)[number]) => boolean | undefined) =>
      tools
        .filter(test)
        .map((tool) => tool.name)
        .sort();
    expect(named((tool) => !tool.annotations?.readOnlyHint)).toEqual([
      'publish_game_config',
      'reorder_games',
      'restore_game_config',
      'update_game',
    ]);
    expect(named((tool) => tool.annotations?.destructiveHint)).toEqual([
      'publish_game_config',
      'restore_game_config',
    ]);
  });

  it.each([
    ['list_games', {}, 'GET', '/admin/games', undefined],
    [
      'update_game',
      { gameType: 'caro', displayName: null, descriptionVi: 'Năm quân.', hidden: true },
      'PATCH',
      '/admin/games/caro',
      { displayName: null, description: { vi: 'Năm quân.' }, hidden: true },
    ],
    [
      'reorder_games',
      { gameTypes: ['caro', 'catan'] },
      'PUT',
      '/admin/games/order',
      { gameTypes: ['caro', 'catan'] },
    ],
    ['get_game_config', { gameType: 'caro' }, 'GET', '/games/caro/config', undefined],
    [
      'get_game_config',
      { gameType: 'caro', version: 2 },
      'GET',
      '/admin/games/caro/configs/2',
      undefined,
    ],
    [
      'get_default_game_config',
      { gameType: 'caro' },
      'GET',
      '/admin/games/caro/config-default',
      undefined,
    ],
    [
      'list_game_config_versions',
      { gameType: 'caro' },
      'GET',
      '/admin/games/caro/configs?limit=25&offset=0',
      undefined,
    ],
    [
      'validate_game_config',
      { gameType: 'caro', config: { boardSize: 15 } },
      'POST',
      '/admin/games/caro/configs/validate',
      { config: { boardSize: 15 } },
    ],
    [
      'get_config_replay_impact',
      { gameType: 'caro' },
      'GET',
      '/admin/games/caro/replay-impact',
      undefined,
    ],
    [
      'publish_game_config',
      { gameType: 'caro', config: { boardSize: 19 }, expectedVersion: 1, note: 'Bigger' },
      'POST',
      '/admin/games/caro/configs',
      { config: { boardSize: 19 }, expectedVersion: 1, note: 'Bigger' },
    ],
    [
      'restore_game_config',
      { gameType: 'caro', version: 1, expectedVersion: 2 },
      'POST',
      '/admin/games/caro/configs/1/restore',
      { expectedVersion: 2 },
    ],
  ])('%s %j sends %s %s', async (name, args, method, path, body) => {
    const { client, platform } = await connect(() => ({ body: { ok: true } }));
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError).toBeFalsy();
    expect(result.content).toEqual([{ type: 'text', text: '{\n  "ok": true\n}' }]);
    expect(platform.calls).toEqual([{ method, path: `/api${path}`, body }]);
  });

  it('hands a refusal back with its code, for the model to act on', async () => {
    const error = {
      code: ErrorCodes.GameConfigConflict,
      message: 'A newer config has been published.',
      details: { latestVersion: 3 },
    };
    const { client } = await connect(() => ({ status: 409, body: { error } }));
    const result = await client.callTool({
      name: 'publish_game_config',
      arguments: { gameType: 'caro', config: {}, expectedVersion: 1 },
    });
    expect(result.isError).toBe(true);
    expect(JSON.parse((result.content[0] as { text: string }).text)).toEqual(error);
  });

  it('keeps an id from reaching any other path', async () => {
    const { client, platform } = await connect();
    await client.callTool({
      name: 'get_default_game_config',
      arguments: { gameType: '../users' },
    });
    expect(platform.calls[0]?.path).toBe('/api/admin/games/..%2Fusers/config-default');
  });
});
