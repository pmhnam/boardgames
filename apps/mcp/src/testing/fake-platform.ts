import { ErrorCodes } from '@bgp/shared-types';

export interface Call {
  method: string;
  path: string;
  body: unknown;
}

interface Answer {
  status?: number;
  body?: unknown;
  /** Sent as it is, instead of `body` as JSON. */
  raw?: string;
}

/** Stands in for the platform's HTTP API: handles sign-in itself, and asks `reply` for the rest. */
export function fakePlatform(reply: (call: Call) => Answer) {
  const calls: Call[] = [];
  let signIns = 0;
  let refusing = false;
  let validToken = '';

  const respond = ({ status = 200, body, raw }: Answer) =>
    new Response(raw ?? JSON.stringify(body), { status });

  const fakeFetch: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const call: Call = {
      method: init?.method ?? 'GET',
      path: url.pathname + url.search,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
    if (call.path === '/api/auth/admin/login') {
      signIns += 1;
      if (refusing) {
        const error = { code: ErrorCodes.InvalidCredentials, message: 'Wrong.' };
        return respond({ status: 401, body: { error } });
      }
      validToken = `token-${signIns}`;
      return respond({ body: { accessToken: validToken } });
    }
    if (new Headers(init?.headers).get('authorization') !== `Bearer ${validToken}`) {
      const error = { code: ErrorCodes.Unauthorized, message: 'Expired.' };
      return respond({ status: 401, body: { error } });
    }
    calls.push(call);
    return respond(reply(call));
  };

  return {
    fetch: fakeFetch,
    /** Every request that was let in, sign-ins aside. */
    calls,
    signIns: () => signIns,
    endSessions: () => void (validToken = 'none'),
    refuseSignIn: (refuse: boolean) => void (refusing = refuse),
  };
}
