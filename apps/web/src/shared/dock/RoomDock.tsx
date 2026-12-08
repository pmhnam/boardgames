import { useEffect, useId, useRef, useState } from 'react';
import { useT } from '../i18n/useT';
import { usePeerVolumes, peerVolumeOf } from '../voice/peer-volume';
import { PeerAudio } from '../voice/PeerAudio';
import { availableChoice, deviceOptions } from '../voice/devices';
import { noticeText } from '../voice/voice-text';
import { voiceSupported } from '../voice/VoiceCall';
import { useVoiceActions, useVoiceView } from '../voice/VoiceProvider';
import { useMusicActions, useMusicView } from '../music/MusicProvider';
import { ChevronIcon, MicIcon, NoteIcon } from './icons';
import { MusicPanel, MusicProgress, MusicStrip, useMusicDock } from './MusicParts';
import { VoicePanel, VoiceStrip } from './VoiceParts';
import './dock.css';

const EXPANDED_KEY = 'bgp-dock-expanded';

function loadExpanded(): boolean {
  try {
    return localStorage.getItem(EXPANDED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * One slim bar under the header for a room's call and its music, for as long as either is on:
 * who is talking and what is playing at a glance, with the details a press away. It stays while
 * the viewer goes from page to page.
 */
export function RoomDock() {
  const t = useT();
  const { call, notice, choice, devices } = useVoiceView();
  const { dismissNotice } = useVoiceActions();
  const music = useMusicDock();
  const [volumes, setPeerVolume] = usePeerVolumes();
  const [expanded, setExpandedState] = useState(loadExpanded);
  const panelId = useId();
  const linkRef = useRef<HTMLInputElement>(null);
  const [focusLink, setFocusLink] = useState(false);

  const outputs = deviceOptions(devices, 'audiooutput', String);
  const sinkId = availableChoice(outputs, choice.output);
  const showMusic = music.open && music.roomId !== null;

  const setExpanded = (next: boolean) => {
    setExpandedState(next);
    try {
      localStorage.setItem(EXPANDED_KEY, next ? '1' : '0');
    } catch {
      // Kept for this page only.
    }
  };

  useEffect(() => {
    if (expanded && focusLink) {
      linkRef.current?.focus();
      setFocusLink(false);
    }
  }, [expanded, focusLink]);

  if (!call && !showMusic) {
    if (!notice) return null;
    return (
      <p className="dock-notice" role="alert">
        <span>{noticeText(t, notice)}</span>
        <button type="button" className="secondary" onClick={dismissNotice}>
          {t('voice.dismiss')}
        </button>
      </p>
    );
  }

  return (
    <section className="dock" aria-label={t('dock.label')}>
      <div className="dock-row">
        {call && <VoiceStrip call={call} />}
        {call && showMusic && <span className="dock-divider" aria-hidden="true" />}
        {showMusic && (
          <MusicStrip
            music={music}
            onAdd={() => {
              setExpanded(true);
              setFocusLink(true);
            }}
          />
        )}
        <span className="dock-end">
          {showMusic && !music.listening && !music.current && !call && (
            <button
              type="button"
              className="dock-button"
              aria-label={t('music.close')}
              title={t('music.close')}
              onClick={() => music.setOpen(false)}
            >
              ✕
            </button>
          )}
          <button
            type="button"
            className="dock-button"
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={expanded ? t('dock.collapse') : t('dock.expand')}
            title={expanded ? t('dock.collapse') : t('dock.expand')}
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronIcon up={expanded} />
          </button>
        </span>
        {showMusic && <MusicProgress music={music} />}
      </div>

      {call?.peers.map(
        (peer) =>
          peer.stream && (
            <PeerAudio
              key={peer.peerId}
              stream={peer.stream}
              sinkId={sinkId}
              volume={peerVolumeOf(volumes, peer.userId)}
            />
          ),
      )}

      {(notice || music.message) && (
        <div className="dock-messages">
          {notice && (
            <p className="dock-message" role="alert">
              <span>{noticeText(t, notice)}</span>
              <button type="button" className="link" onClick={dismissNotice}>
                {t('voice.dismiss')}
              </button>
            </p>
          )}
          {music.message && (
            <p className="dock-message" role="alert">
              <span>{music.message}</span>
              <button type="button" className="link" onClick={music.clearMessage}>
                {t('voice.dismiss')}
              </button>
            </p>
          )}
        </div>
      )}

      {expanded && (
        <div id={panelId} className={call && showMusic ? 'dock-panel two' : 'dock-panel'}>
          {call && <VoicePanel call={call} volumes={volumes} setVolume={setPeerVolume} />}
          {showMusic && <MusicPanel music={music} linkRef={linkRef} />}
        </div>
      )}
    </section>
  );
}

/** In the header, on a page whose room has a call the viewer is not in. */
export function VoiceJoinButton() {
  const t = useT();
  const { call, offeredRoomId } = useVoiceView();
  const { join } = useVoiceActions();
  if (offeredRoomId === null || call?.roomId === offeredRoomId || !voiceSupported()) return null;
  return (
    <button type="button" className="secondary header-pill" onClick={() => join(offeredRoomId)}>
      <MicIcon />
      <span>{t('voice.join')}</span>
    </button>
  );
}

/** In the header, on a page of a room whose music is not showing. */
export function MusicOpenButton() {
  const t = useT();
  const { roomId, open } = useMusicView();
  const { setOpen } = useMusicActions();
  if (roomId === null || open) return null;
  return (
    <button type="button" className="secondary header-pill" onClick={() => setOpen(true)}>
      <NoteIcon />
      <span>{t('music.open')}</span>
    </button>
  );
}
