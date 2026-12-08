import { parseYoutubeVideoId } from '@bgp/shared-types';
import { describe, expect, it } from 'vitest';

const ID = 'dQw4w9WgXcQ';

describe('reading a YouTube link', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?list=PL123&v=${ID}&t=42s`,
    `http://youtube.com/watch?v=${ID}`,
    `youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}&si=abc`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=xyz&t=10`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}?start=3`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  ${ID}  `,
  ])('finds the video in %s', (link) => {
    expect(parseYoutubeVideoId(link)).toBe(ID);
  });

  it.each([
    '',
    'never gonna give you up',
    'https://www.youtube.com/',
    'https://www.youtube.com/watch?v=short',
    `https://www.youtube.com/@channel`,
    `https://vimeo.com/${ID}`,
    `https://evil.example/watch?v=${ID}`,
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `javascript:alert(1)//youtu.be/${ID}`,
  ])('finds no video in %j', (link) => {
    expect(parseYoutubeVideoId(link)).toBeNull();
  });
});
