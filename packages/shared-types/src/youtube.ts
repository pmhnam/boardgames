const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const WATCH_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/** Paths whose next segment is the video's id. */
const ID_PATHS = new Set(['embed', 'shorts', 'live', 'v', 'e']);

/** Scheme (optional), host, then whatever path and query follow. */
const LINK = /^(?:https?:\/\/)?([^/?#\s]+)(\/[^?#\s]*)?(\?[^#\s]*)?(#\S*)?$/i;

/**
 * The id of the YouTube video a link points at, or null when it points at none. Takes what
 * people paste: watch, share, Shorts, embed and YouTube Music links, or a bare id.
 */
export function parseYoutubeVideoId(input: string): string | null {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;
  const match = LINK.exec(text);
  if (!match) return null;
  const host = (match[1] ?? '').toLowerCase();
  const segments = (match[2] ?? '').split('/').filter(Boolean);
  let id: string | undefined;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    id = segments[0];
  } else if (WATCH_HOSTS.has(host)) {
    if (segments[0] === 'watch') id = queryValue(match[3] ?? '', 'v');
    else if (segments[0] !== undefined && ID_PATHS.has(segments[0])) id = segments[1];
  }
  return id !== undefined && VIDEO_ID.test(id) ? id : null;
}

function queryValue(query: string, name: string): string | undefined {
  for (const pair of query.replace(/^\?/, '').split('&')) {
    const [key, value] = pair.split('=');
    if (key === name) return value;
  }
  return undefined;
}
