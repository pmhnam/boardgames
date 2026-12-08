import { useEffect } from 'react';
import { useAuthStore } from '../../features/auth/auth.store';
import { Avatar } from '../components/Avatar';
import { useT, type Translate } from '../i18n/useT';
import { DevicePicker } from '../voice/DevicePicker';
import { peerVolumeOf, type PeerVolumes } from '../voice/peer-volume';
import type { CallPeer, CallState } from '../voice/VoiceCall';
import { useVoiceActions } from '../voice/VoiceProvider';
import { LeaveCallIcon, MicIcon, SpeakerIcon } from './icons';

/** Faces shown in the bar before the rest are counted. */
const MAX_FACES = 5;

interface Face {
  key: string;
  userId: string;
  name: string;
  muted: boolean;
  speaking: boolean;
  link?: CallPeer['link'];
}

function facesOf(call: CallState, me: { userId: string; name: string }): Face[] {
  return [
    { key: 'me', userId: me.userId, name: me.name, muted: call.muted, speaking: call.speaking },
    ...call.peers.map((peer) => ({
      key: peer.peerId,
      userId: peer.userId,
      name: peer.displayName,
      muted: peer.muted,
      speaking: peer.speaking,
      link: peer.link,
    })),
  ];
}

function useMe() {
  const user = useAuthStore((state) => state.session?.user);
  return { userId: user?.id ?? '', name: user?.displayName ?? '' };
}

function faceClass(face: Face): string {
  return ['dock-face', face.speaking && !face.muted && 'speaking', face.muted && 'muted', face.link]
    .filter(Boolean)
    .join(' ');
}

/** One person in the call: their colour, lit while they are heard. */
function FaceAvatar({ face }: { face: Face }) {
  return (
    <span className={faceClass(face)}>
      <Avatar person={{ userId: face.userId, displayName: face.name }} size="small" />
      {face.muted && (
        <span className="dock-face-badge">
          <MicIcon off />
        </span>
      )}
    </span>
  );
}

/** Whether a key press is someone typing, which a shortcut must leave alone. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}

/** M turns the microphone off and on, anywhere on the page but in a field. */
function useMuteShortcut(enabled: boolean, toggle: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'm' && event.key !== 'M') return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, toggle]);
}

/** The call in the bar: who is in it, who is speaking, and the microphone and leave buttons. */
export function VoiceStrip({ call }: { call: CallState }) {
  const t = useT();
  const me = useMe();
  const { leave, toggleMute } = useVoiceActions();
  const joined = call.status === 'joined';
  useMuteShortcut(joined, toggleMute);

  const faces = facesOf(call, me);
  const shown = faces.length > MAX_FACES ? faces.slice(0, MAX_FACES - 1) : faces;
  const hidden = faces.length - shown.length;
  const speakingNames = faces.filter((face) => face.speaking && !face.muted).map((f) => f.name);
  const muteLabel = t('voice.muteShortcut', {
    action: call.muted ? t('voice.unmute') : t('voice.mute'),
  });

  return (
    <div className="dock-voice">
      {joined ? (
        <ul className="dock-faces" aria-label={t('voice.people')}>
          {shown.map((face) => (
            <li key={face.key} title={face.name}>
              <FaceAvatar face={face} />
              <span className="sr-only">
                {face.name}
                {face.muted ? `, ${t('voice.isMuted')}` : ''}
              </span>
            </li>
          ))}
          {hidden > 0 && (
            <li>
              <span className="avatar small more">{t('voice.more', { n: hidden })}</span>
            </li>
          )}
        </ul>
      ) : (
        <span className="dock-status muted" role="status">
          {t('voice.joining')}
        </span>
      )}
      {/* Who is speaking, for those who cannot see the rings light up. */}
      <span className="sr-only" aria-live="polite">
        {speakingNames.length > 0 ? `${speakingNames.join(', ')} ${t('voice.isSpeaking')}` : ''}
      </span>
      <button
        type="button"
        className={call.muted ? 'dock-button danger' : 'dock-button'}
        aria-pressed={call.muted}
        aria-label={muteLabel}
        title={muteLabel}
        disabled={!joined}
        onClick={toggleMute}
      >
        <MicIcon off={call.muted} />
      </button>
      <button
        type="button"
        className="dock-button leave"
        aria-label={t('voice.leave')}
        title={t('voice.leave')}
        onClick={leave}
      >
        <LeaveCallIcon />
      </button>
    </div>
  );
}

function stateOf(t: Translate, face: Face): string | null {
  if (face.muted) return t('voice.isMuted');
  if (face.link === 'connecting') return t('voice.connecting');
  if (face.link === 'failed') return t('voice.failed');
  if (face.speaking) return t('voice.isSpeaking');
  return null;
}

/** The call in full: everyone in it, how loud each is heard here, and the devices. */
export function VoicePanel({
  call,
  volumes,
  setVolume,
}: {
  call: CallState;
  volumes: PeerVolumes;
  setVolume(userId: string, volume: number): void;
}) {
  const t = useT();
  const me = useMe();
  const faces = facesOf(call, me);

  return (
    <div className="dock-column">
      <h2 className="dock-heading">{t('voice.people')}</h2>
      <ul className="dock-people">
        {faces.map((face) => {
          const state = stateOf(t, face);
          const own = face.key === 'me';
          const volume = peerVolumeOf(volumes, face.userId);
          return (
            <li key={face.key} className="dock-person">
              <FaceAvatar face={face} />
              <span className="dock-person-name">
                <span className="dock-ellipsis">
                  {face.name}
                  {own && <span className="muted"> {t('voice.you')}</span>}
                </span>
                {state && <span className="dock-person-state muted">{state}</span>}
              </span>
              {!own && (
                <span className="dock-person-volume">
                  <button
                    type="button"
                    className={volume === 0 ? 'dock-button small danger' : 'dock-button small'}
                    aria-pressed={volume === 0}
                    aria-label={
                      volume === 0
                        ? t('voice.peerUnsilence', { name: face.name })
                        : t('voice.peerSilence', { name: face.name })
                    }
                    title={
                      volume === 0
                        ? t('voice.peerUnsilence', { name: face.name })
                        : t('voice.peerSilence', { name: face.name })
                    }
                    onClick={() => setVolume(face.userId, volume === 0 ? 100 : 0)}
                  >
                    <SpeakerIcon level={volume} />
                  </button>
                  <input
                    type="range"
                    className="dock-range"
                    min={0}
                    max={100}
                    value={volume}
                    aria-label={t('voice.peerVolume', { name: face.name })}
                    onChange={(event) => setVolume(face.userId, Number(event.target.value))}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {call.status === 'joined' && (
        <>
          <h2 className="dock-heading">{t('voice.devices')}</h2>
          <DevicePicker />
        </>
      )}
    </div>
  );
}
