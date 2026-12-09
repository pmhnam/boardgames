import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { NoiTuConfig, NoiTuView } from '@bgp/game-noi-tu';
import {
  ErrorCodes,
  type AuthSessionDto,
  type MatchDto,
  type MatchHistoryDto,
  type MatchReplayDto,
  type RoomDto,
  type StartRoomResponse,
} from '@bgp/shared-types';
import { GameActionService } from '../src/modules/matches/game-action.service.js';
import { MatchesService } from '../src/modules/matches/matches.service.js';
import { startAdminHarness, type AdminHarness } from './admin-harness.js';

const GAME = 'noi-tu';
const QUICK: NoiTuConfig = {
  turnSecondsOptions: [3],
  defaultTurnSeconds: 3,
  voteSeconds: 3,
  addedWords: [],
  removedWords: [],
};

/** A game whose engine declares time limits has them kept by the server. */
describe('engine-declared deadlines', () => {
  let harness: AdminHarness;
  let host: AuthSessionDto;
  let guest: AuthSessionDto;

  beforeAll(async () => {
    harness = await startAdminHarness();
    const admin = await harness.loginAsAdmin();
    const published = await harness.request(
      'POST',
      `/admin/games/${GAME}/configs`,
      admin.body.accessToken,
      {
        config: QUICK,
        expectedVersion: 1,
      },
    );
    expect(published.status).toBe(201);
    host = await harness.loginAsGuest('Host');
    guest = await harness.loginAsGuest('Guest');
  });

  afterAll(async () => {
    await harness?.close();
  });

  async function startMatch(): Promise<string> {
    const room = await harness.request<RoomDto>('POST', '/rooms', host.accessToken, {
      gameType: GAME,
    });
    await harness.request('POST', `/rooms/${room.body.id}/join`, guest.accessToken);
    await harness.request('POST', `/rooms/${room.body.id}/ready`, host.accessToken, {
      ready: true,
    });
    await harness.request('POST', `/rooms/${room.body.id}/ready`, guest.accessToken, {
      ready: true,
    });
    const started = await harness.request<StartRoomResponse>(
      'POST',
      `/rooms/${room.body.id}/start`,
      host.accessToken,
    );
    return started.body.matchId;
  }

  it('sends the deadline with the state, and settles it when nobody acts', async () => {
    const matchId = await startMatch();
    const message = await harness.app.get(MatchesService).getStateMessage(matchId, host.user.id);
    const view = message.state as NoiTuView;
    expect(message.deadline).toEqual({ at: view.turnDeadline, playerId: view.speakerId });
    expect(message.serverNow).toEqual(expect.any(String));

    // Two players: the first to run out of time loses.
    let match = await harness.request<MatchDto>('GET', `/matches/${matchId}`, host.accessToken);
    for (let attempt = 0; attempt < 200 && match.body.status === 'playing'; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      match = await harness.request<MatchDto>('GET', `/matches/${matchId}`, host.accessToken);
    }
    expect(match.body.status).toBe('finished');
    expect(match.body.version).toBe(1);

    const history = await harness.request<MatchHistoryDto>(
      'GET',
      `/matches/${matchId}/history`,
      host.accessToken,
    );
    expect(history.body.actions).toHaveLength(1);
    expect(history.body.actions[0]).toMatchObject({
      playerId: view.speakerId,
      actionType: 'TIMEOUT',
    });

    const replay = await harness.request<MatchReplayDto>(
      'GET',
      `/matches/${matchId}/replay`,
      host.accessToken,
    );
    expect(replay.status).toBe(200);
    expect((replay.body.frames.at(-1)?.state as NoiTuView).phase).toBe('FINISHED');
  }, 20_000);

  it('applies a deadline once, and not before it is due', async () => {
    const matchId = await startMatch();
    const actions = harness.app.get(GameActionService);
    const early = await actions.executeOnDeadline({ matchId, expectedVersion: 0, now: new Date() });
    expect(early).toBeNull();

    const later = new Date(Date.now() + 60_000);
    const applied = await actions.executeOnDeadline({ matchId, expectedVersion: 0, now: later });
    expect(applied).toMatchObject({ version: 1, duplicate: false });

    await expect(
      actions.executeOnDeadline({ matchId, expectedVersion: 0, now: later }),
    ).rejects.toMatchObject({ code: ErrorCodes.MatchNotPlaying });
  });
});
