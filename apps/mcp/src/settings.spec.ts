import { describe, expect, it } from 'vitest';
import { readSettings } from './settings.js';

const account = { BGP_ADMIN_USERNAME: 'Operator', BGP_ADMIN_PASSWORD: ' secret with spaces ' };

describe('readSettings', () => {
  it('points at the API on this machine unless told otherwise', () => {
    expect(readSettings(account)).toEqual({
      apiUrl: 'http://localhost:3000',
      username: 'Operator',
      password: ' secret with spaces ',
    });
    expect(readSettings({ ...account, BGP_API_URL: 'https://games.example/' }).apiUrl).toBe(
      'https://games.example',
    );
  });

  it('refuses to start without an account', () => {
    expect(() => readSettings({ BGP_ADMIN_USERNAME: 'Operator' })).toThrow(/BGP_ADMIN_PASSWORD/);
  });

  it('refuses to send the password in the clear to another machine', () => {
    expect(() => readSettings({ ...account, BGP_API_URL: 'http://games.example' })).toThrow(
      /https/,
    );
    expect(() => readSettings({ ...account, BGP_API_URL: 'http://127.0.0.1:3100' })).not.toThrow();
  });
});
