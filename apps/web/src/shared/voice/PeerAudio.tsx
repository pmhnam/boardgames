import { useEffect, useRef } from 'react';
import { outputSelectable } from './devices';

/** Plays one person's voice. It has to be an element on the page for the browser to play it. */
export function PeerAudio({
  stream,
  sinkId,
  volume,
}: {
  stream: MediaStream;
  sinkId: string | null;
  /** 0 to 100, as this browser's person chose for this voice. */
  volume: number;
}) {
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
  useEffect(() => {
    const element = ref.current;
    if (element) element.volume = Math.min(1, Math.max(0, volume / 100));
  }, [volume]);
  return <audio ref={ref} autoPlay />;
}
