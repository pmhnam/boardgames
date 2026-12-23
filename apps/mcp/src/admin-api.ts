import {
  ErrorCodes,
  type ApiError,
  type ApiErrorBody,
  type AuthSessionDto,
} from '@bgp/shared-types';
import type { Settings } from './settings.js';

/** The platform said no. `error` is what it said, with its stable code. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly error: ApiError,
  ) {
    super(error.message);
  }
}

const TIMEOUT_MS = 30_000;

/**
 * The same admin REST API the web admin area uses, signed in as an administrator. Every check
 * and rule stays on the server, and what is changed is recorded under this account.
 */
export class AdminApi {
  /** Shared by requests made at once, so they sign in once between them. */
  private session: Promise<string> | null = null;

  constructor(
    private readonly settings: Settings,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const session = this.signIn();
    try {
      return await this.send<T>(method, path, body, await session);
    } catch (error) {
      // Only an ended session is worth signing in again for. Wrong credentials have a code of
      // their own: they stay wrong, and trying again would only use up the sign-in limit.
      const ended =
        error instanceof ApiRequestError && error.error.code === ErrorCodes.Unauthorized;
      if (!ended) throw error;
    }
    // The session ran out. Whoever notices first replaces it.
    if (this.session === session) this.session = null;
    return this.send<T>(method, path, body, await this.signIn());
  }

  private signIn(): Promise<string> {
    if (this.session) return this.session;
    const { username, password } = this.settings;
    const session = this.send<AuthSessionDto>('POST', '/auth/admin/login', {
      username,
      password,
    }).then((reply) => reply.accessToken);
    this.session = session;
    session.catch(() => {
      if (this.session === session) this.session = null;
    });
    return session;
  }

  private async send<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
    const response = await this.fetchImpl(`${this.settings.apiUrl}/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return (await response.json()) as T;

    const fallback: ApiError = {
      code: ErrorCodes.Internal,
      message: `The platform answered ${response.status} ${response.statusText}`.trim(),
    };
    const error = await response
      .json()
      .then((parsed) => (parsed as Partial<ApiErrorBody> | null)?.error ?? fallback)
      .catch(() => fallback);
    throw new ApiRequestError(response.status, error);
  }
}
