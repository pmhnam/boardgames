import { useCallback, useState } from 'react';

const KEY = 'bgp-voice-peer-volumes';
export const DEFAULT_PEER_VOLUME = 100;

/** How loud each person in a call is heard here, 0 to 100, by user id. Only this browser's. */
export type PeerVolumes = Readonly<Record<string, number>>;

function clamp(volume: number): number {
  return Math.round(Math.min(100, Math.max(0, volume)));
}

/** What was stored, keeping only sensible entries: storage is anybody's to edit. */
export function parsePeerVolumes(raw: string | null): PeerVolumes {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const volumes: Record<string, number> = {};
    for (const [userId, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value)) volumes[userId] = clamp(value);
    }
    return volumes;
  } catch {
    return {};
  }
}

/** Sets one person's volume. Back at the default, they are not stored at all. */
export function withPeerVolume(volumes: PeerVolumes, userId: string, volume: number): PeerVolumes {
  const next = { ...volumes };
  const value = clamp(volume);
  if (value === DEFAULT_PEER_VOLUME) delete next[userId];
  else next[userId] = value;
  return next;
}

export function peerVolumeOf(volumes: PeerVolumes, userId: string): number {
  return volumes[userId] ?? DEFAULT_PEER_VOLUME;
}

function load(): PeerVolumes {
  try {
    return parsePeerVolumes(localStorage.getItem(KEY));
  } catch {
    return {};
  }
}

export function usePeerVolumes(): [PeerVolumes, (userId: string, volume: number) => void] {
  const [volumes, setVolumes] = useState<PeerVolumes>(load);
  const set = useCallback((userId: string, volume: number) => {
    setVolumes((previous) => {
      const next = withPeerVolume(previous, userId, volume);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Kept for this page only.
      }
      return next;
    });
  }, []);
  return [volumes, set];
}
