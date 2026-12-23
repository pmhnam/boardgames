import { ErrorCodes } from '@bgp/shared-types';
import { describe, expect, it } from 'vitest';
import { AdminApi } from './admin-api.js';
import { fakePlatform } from './testing/fake-platform.js';

const settings = { apiUrl: 'http://localhost:3000', username: 'Operator', password: 'secret' };

describe('AdminApi', () => {
  it('signs in once, however many requests are made at the same time', async () => {
    const platform = fakePlatform(() => ({ body: [] }));
    const api = new AdminApi(settings, platform.fetch);
    await Promise.all([api.request('GET', '/admin/games'), api.request('GET', '/admin/games')]);
    await api.request('GET', '/admin/games');

    expect(platform.signIns()).toBe(1);
    expect(platform.calls).toHaveLength(3);
    expect(platform.calls[0]).toMatchObject({ method: 'GET', path: '/api/admin/games' });
  });

  it('signs in again when the session has ended, and repeats the request', async () => {
    const platform = fakePlatform(() => ({ body: 'done' }));
    const api = new AdminApi(settings, platform.fetch);
    await api.request('GET', '/admin/games');
    platform.endSessions();

    expect(await api.request('PUT', '/admin/games/order', { gameTypes: ['caro'] })).toBe('done');
    expect(platform.signIns()).toBe(2);
    expect(platform.calls.at(-1)).toMatchObject({ body: { gameTypes: ['caro'] } });
  });

  it('does not try a wrong password twice in one request, but can recover later', async () => {
    const platform = fakePlatform(() => ({ body: 'done' }));
    platform.refuseSignIn(true);
    const api = new AdminApi(settings, platform.fetch);
    await expect(api.request('GET', '/admin/games')).rejects.toMatchObject({
      error: { code: ErrorCodes.InvalidCredentials },
    });
    expect(platform.signIns()).toBe(1);

    platform.refuseSignIn(false);
    expect(await api.request('GET', '/admin/games')).toBe('done');
  });

  it('passes on the stable code of a refusal, and copes with one that is not JSON', async () => {
    const platform = fakePlatform(({ path }) =>
      path.endsWith('/broken')
        ? { status: 502, raw: '<html>Bad gateway</html>' }
        : { status: 404, body: { error: { code: ErrorCodes.UnknownGameType, message: 'No.' } } },
    );
    const api = new AdminApi(settings, platform.fetch);
    await expect(api.request('GET', '/admin/games/chess')).rejects.toMatchObject({
      status: 404,
      error: { code: ErrorCodes.UnknownGameType, message: 'No.' },
    });
    await expect(api.request('GET', '/broken')).rejects.toMatchObject({
      status: 502,
      error: { code: ErrorCodes.Internal },
    });
  });
});
