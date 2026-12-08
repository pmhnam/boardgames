import { useEffect, useId, useRef, useState } from 'react';
import { useAuthStore } from '../../features/auth/auth.store';
import { errorText } from '../i18n/errors';
import { useT, type Translate } from '../i18n/useT';
import type { MessageKey } from '../i18n/vi';
import { availableChoice, deviceOptions, outputSelectable } from './devices';
import { voiceSupported, type CallPeer, type VoiceProblem } from './VoiceCall';
import { useVoiceActions, useVoiceView, type VoiceNotice } from './VoiceProvider';
import './voice.css';

const PROBLEM_TEXT: Record<VoiceProblem, MessageKey> = {
  unsupported: 'voice.unsupported',
  'mic-denied': 'voice.micDenied',
  'mic-missing': 'voice.micMissing',
  'mic-failed': 'voice.micFailed',
};

function noticeText(t: Translate, notice: VoiceNotice): string {
  if (notice.kind === 'problem') return t(PROBLEM_TEXT[notice.problem]);
  if (notice.kind === 'removed') return t('voice.removed');
  return errorText(t, notice.error);
}

function MicIcon({ off = false }: { off?: boolean }) {
  return (
    <svg className="voice-icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
      {off && <path className="voice-icon-slash" d="M4 4l16 16" />}
    </svg>
  );
}

function HeadsetIcon() {
  return (
    <svg className="voice-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <path d="M4 15a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2zM20 15a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2z" />
    </svg>
  );
}

/** Plays one person's voice. It has to be an element on the page for the browser to play it. */
function PeerAudio({ stream, sinkId }: { stream: MediaStream; sinkId: string | null }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.srcObject = stream;
    void element.play().catch(() => undefined);
    return () => {
      element.srcObject = null;
    };
  }, [stream]);
  useEffect(() => {
    const element = ref.current;
    if (!element || !outputSelectable()) return;
    // An empty id is the system's speakers. Refused, the sound stays where it was.
    void element.setSinkId(sinkId ?? '').catch(() => undefined);
  }, [sinkId]);
  return <audio ref={ref} autoPlay />;
}

function Person({
  name,
  note,
  muted,
  speaking,
  link,
}: {
  name: string;
  note?: string;
  muted: boolean;
  speaking: boolean;
  link?: CallPeer['link'];
}) {
  const t = useT();
  const state = muted
    ? t('voice.isMuted')
    : link === 'connecting'
      ? t('voice.connecting')
      : link === 'failed'
        ? t('voice.failed')
        : speaking
          ? t('voice.isSpeaking')
          : null;
  const classes = ['voice-person', speaking && 'speaking', muted && 'muted', link]
    .filter(Boolean)
    .join(' ');
  return (
    <li className={classes}>
      <span className="voice-dot" aria-hidden="true">
        {muted && <MicIcon off />}
      </span>
      <span className="voice-name">
        {name}
        {note && <span className="muted"> {note}</span>}
      </span>
      {state && (
        <span className={link === 'connecting' || link === 'failed' ? 'voice-state' : 'sr-only'}>
          {' '}
          {state}
        </span>
      )}
    </li>
  );
}

/** Where the viewer's voice comes from and where the call's sound goes. */
function DevicePicker() {
  const t = useT();
  const id = useId();
  const { choice, devices, inputProblem } = useVoiceView();
  const { setInput, setOutput } = useVoiceActions();
  const inputs = deviceOptions(devices, 'audioinput', (n) => t('voice.unnamedMic', { n }));
  const outputs = deviceOptions(devices, 'audiooutput', (n) => t('voice.unnamedSpeaker', { n }));
  const canChooseOutput = outputSelectable();

  return (
    <div className="voice-devices">
      <label htmlFor={`${id}-input`}>{t('voice.microphone')}</label>
      <select
        id={`${id}-input`}
        value={availableChoice(inputs, choice.input) ?? ''}
        onChange={(event) => setInput(event.target.value || null)}
      >
        <option value="">{t('voice.systemDevice')}</option>
        {inputs.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <label htmlFor={`${id}-output`}>{t('voice.speaker')}</label>
      {canChooseOutput ? (
        <select
          id={`${id}-output`}
          value={availableChoice(outputs, choice.output) ?? ''}
          onChange={(event) => setOutput(event.target.value || null)}
        >
          <option value="">{t('voice.systemDevice')}</option>
          {outputs.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <span id={`${id}-output`} className="muted">
          {t('voice.outputUnsupported')}
        </span>
      )}
      {inputProblem && (
        <p className="error" role="alert">
          {t(PROBLEM_TEXT[inputProblem])}
        </p>
      )}
    </div>
  );
}

/** In the header, on a page whose room has a call the viewer is not in. */
export function VoiceJoinButton() {
  const t = useT();
  const { call, offeredRoomId } = useVoiceView();
  const { join } = useVoiceActions();
  if (offeredRoomId === null || call?.roomId === offeredRoomId || !voiceSupported()) return null;
  return (
    <button type="button" className="secondary voice-join" onClick={() => join(offeredRoomId)}>
      <MicIcon />
      <span>{t('voice.join')}</span>
    </button>
  );
}

/**
 * Under the header for as long as the viewer is in a call: who is in it, who is speaking, and
 * the two things to do about it. It stays while they go from page to page.
 */
export function VoiceBar() {
  const t = useT();
  const { call, notice, choice, devices } = useVoiceView();
  const { leave, toggleMute, dismissNotice } = useVoiceActions();
  const myName = useAuthStore((state) => state.session?.user.displayName) ?? '';
  const [picking, setPicking] = useState(false);
  const pickerId = useId();
  const outputs = deviceOptions(devices, 'audiooutput', String);
  const sinkId = availableChoice(outputs, choice.output);

  if (!call) {
    if (!notice) return null;
    return (
      <p className="voice-notice" role="alert">
        <span>{noticeText(t, notice)}</span>
        <button type="button" className="secondary" onClick={dismissNotice}>
          {t('voice.dismiss')}
        </button>
      </p>
    );
  }

  return (
    <section className="voice-bar" aria-label={t('voice.label')}>
      <MicIcon />
      {call.status === 'joining' ? (
        <p className="voice-people muted" role="status">
          {t('voice.joining')}
        </p>
      ) : (
        <ul className="voice-people">
          <Person name={myName} note={t('voice.you')} muted={call.muted} speaking={call.speaking} />
          {call.peers.map((peer) => (
            <Person
              key={peer.peerId}
              name={peer.displayName}
              muted={peer.muted}
              speaking={peer.speaking}
              link={peer.link}
            />
          ))}
        </ul>
      )}
      {call.peers.map(
        (peer) =>
          peer.stream && <PeerAudio key={peer.peerId} stream={peer.stream} sinkId={sinkId} />,
      )}
      <div className="voice-controls">
        <button
          type="button"
          className="secondary voice-devices-toggle"
          aria-expanded={picking}
          aria-controls={pickerId}
          disabled={call.status !== 'joined'}
          onClick={() => setPicking((open) => !open)}
        >
          <HeadsetIcon />
          <span>{t('voice.devices')}</span>
        </button>
        <button
          type="button"
          className={call.muted ? 'voice-mute on' : 'secondary voice-mute'}
          aria-pressed={call.muted}
          onClick={toggleMute}
        >
          <MicIcon off={call.muted} />
          <span>{call.muted ? t('voice.unmute') : t('voice.mute')}</span>
        </button>
        <button type="button" className="secondary voice-leave" onClick={leave}>
          {t('voice.leave')}
        </button>
      </div>
      {picking && call.status === 'joined' && (
        <div id={pickerId} className="voice-devices-panel">
          <DevicePicker />
        </div>
      )}
    </section>
  );
}
