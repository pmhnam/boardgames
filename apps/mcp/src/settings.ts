/** Where the platform is and who to sign in as, from the environment. */
export interface Settings {
  apiUrl: string;
  username: string;
  password: string;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function readSettings(env: Record<string, string | undefined>): Settings {
  const username = env.BGP_ADMIN_USERNAME?.trim();
  const password = env.BGP_ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error('Set BGP_ADMIN_USERNAME and BGP_ADMIN_PASSWORD to an administrator account.');
  }
  const url = new URL(env.BGP_API_URL?.trim() || 'http://localhost:3000');
  // The password goes over this connection.
  if (url.protocol !== 'https:' && !LOCAL_HOSTS.has(url.hostname)) {
    throw new Error('BGP_API_URL must use https unless the API runs on this machine.');
  }
  return { apiUrl: url.origin, username, password };
}
