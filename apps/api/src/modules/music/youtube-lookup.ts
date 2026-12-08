import { Injectable, Logger } from '@nestjs/common';

/** What YouTube says of a video: its title, that it cannot be played elsewhere, or nothing. */
export type VideoLookup = { title: string } | 'unavailable' | null;

const TIMEOUT_MS = 4000;
const MAX_TITLE_LENGTH = 200;

/**
 * Asks YouTube's oEmbed endpoint about a video. It answers 401 or 403 for one its owner does
 * not let other sites play, and 400 or 404 for one that is not there. Any other failure, its
 * being slow or down included, is not held against the video: it is let in without a title.
 */
@Injectable()
export class YoutubeLookup {
  private readonly logger = new Logger(YoutubeLookup.name);

  async lookup(videoId: string): Promise<VideoLookup> {
    const watch = `https://www.youtube.com/watch?v=${videoId}`;
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if ([400, 401, 403, 404].includes(response.status)) return 'unavailable';
      if (!response.ok) return null;
      const body = (await response.json()) as { title?: unknown };
      return typeof body.title === 'string' && body.title.trim() !== ''
        ? { title: body.title.trim().slice(0, MAX_TITLE_LENGTH) }
        : null;
    } catch (error) {
      this.logger.warn(`YouTube lookup failed for ${videoId}: ${String(error)}`);
      return null;
    }
  }
}
