import { describe, expect, it } from 'vitest';
import { DEFAULT_PEER_VOLUME, parsePeerVolumes, peerVolumeOf, withPeerVolume } from './peer-volume';

describe('how loud each person is heard', () => {
  it('is full volume for anyone not set', () => {
    expect(peerVolumeOf({}, 'ann')).toBe(DEFAULT_PEER_VOLUME);
  });

  it('keeps a set volume within 0 to 100', () => {
    let volumes = withPeerVolume({}, 'ann', 40);
    volumes = withPeerVolume(volumes, 'bo', 250);
    volumes = withPeerVolume(volumes, 'cy', -5);
    expect(volumes).toEqual({ ann: 40, cy: 0 });
    expect(peerVolumeOf(volumes, 'bo')).toBe(100);
  });

  it('forgets a person set back to the default', () => {
    expect(withPeerVolume({ ann: 30 }, 'ann', 100)).toEqual({});
  });

  it('reads only sensible entries from storage', () => {
    expect(parsePeerVolumes('{"ann":55.4,"bo":"loud","cy":900}')).toEqual({ ann: 55, cy: 100 });
    expect(parsePeerVolumes('[1,2]')).toEqual({});
    expect(parsePeerVolumes('not json')).toEqual({});
    expect(parsePeerVolumes(null)).toEqual({});
  });
});
