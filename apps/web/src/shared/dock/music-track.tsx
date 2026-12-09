import type { MusicTrack } from '@bgp/shared-types';
import type { Translate } from '../i18n/useT';

export function trackName(t: Translate, track: MusicTrack): string {
  return track.title ?? t('music.untitled', { id: track.videoId });
}

function thumbnailOf(track: MusicTrack): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(track.videoId)}/mqdefault.jpg`;
}

export function Thumb({ track, className }: { track: MusicTrack; className: string }) {
  return <img className={className} src={thumbnailOf(track)} alt="" loading="lazy" />;
}
