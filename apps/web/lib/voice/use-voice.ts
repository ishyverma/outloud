'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TutorMood } from '../moods';
import { SpokenReply } from './sentences';
import { Speaker } from './speaker';
import type { FromWorker, ToWorker } from './stt.worker';

const USED = 'outloud:voice';

/** Off, getting ready, or a live conversation with the microphone open. */
export type Call = 'off' | 'loading' | 'live';

export function useVoice(onHeard: (text: string) => void) {
  const [call, setCall] = useState<Call>('off');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [caption, setCaption] = useState('');
  const [blocked, setBlocked] = useState(false);
  const worker = useRef<Worker>(null);
  const speaker = useRef<Speaker>(null);
  const closeMic = useRef<() => void>(null);
  const reply = useRef(new SpokenReply());
  const micLevel = useRef(0);
  const heard = useRef(onHeard);
  useEffect(() => {
    heard.current = onHeard;
  });

  const toWorker = useCallback((m: ToWorker, move: Transferable[] = []) => {
    worker.current?.postMessage(m, move);
  }, []);

  const getSpeaker = useCallback(() => {
    speaker.current ??= new Speaker((talking) => {
      setSpeaking(talking);
      toWorker({ type: 'tutor', talking });
    }, setBlocked);
    return speaker.current;
  }, [toWorker]);

  const hangUp = useCallback(() => {
    closeMic.current?.();
    closeMic.current = null;
    micLevel.current = 0;
    setHearing(false);
    setCaption('');
    setCall('off');
  }, []);

  const getWorker = useCallback(() => {
    if (worker.current) return worker.current;
    const w = new Worker(new URL('./stt.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      switch (data.type) {
        case 'progress':
          return setProgress(data.value);
        case 'ready':
          return setCall((c) => (c === 'loading' && closeMic.current ? 'live' : c));
        case 'start':
          // Quiet the tutor at once, and only drop the reply if words follow.
          speaker.current?.hold();
          return setHearing(true);
        case 'caption':
          return setCaption(data.text);
        case 'turn':
          setHearing(false);
          setCaption('');
          if (data.text) heard.current(data.text);
          else speaker.current?.release();
          return;
        case 'error':
          console.error(data.message);
          hangUp();
          speaker.current?.release();
          setError("Voice couldn't start in this browser. You can type instead.");
      }
    };
    worker.current = w;
    return w;
  }, [hangUp]);

  useEffect(() => {
    // Loads the tutor's voice. If it isn't there yet, the browser's own voice steps in.
    void fetch('/api/speech').catch(() => {});
    // Someone who has talked before will probably talk again, and the model is already saved.
    if (localStorage.getItem(USED)) getWorker().postMessage({ type: 'load' } satisfies ToWorker);
    // Browsers keep sound off until the first click or key press.
    const unlock = () => speaker.current?.unlock();
    addEventListener('pointerdown', unlock);
    addEventListener('keydown', unlock);
    return () => {
      removeEventListener('pointerdown', unlock);
      removeEventListener('keydown', unlock);
      closeMic.current?.();
      closeMic.current = null;
      worker.current?.terminate();
      worker.current = null;
      speaker.current?.close();
      speaker.current = null;
    };
  }, [getWorker]);

  /** Opens the microphone and keeps it open until `end`. */
  const start = useCallback(async () => {
    setError('');
    setCall('loading');
    getSpeaker().unlock();
    getWorker();
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({
        // Echo cancellation keeps the tutor from hearing its own voice.
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setCall('off');
      setError('Allow the microphone in your browser to talk, or type instead.');
      return false;
    }
    let audio: AudioContext | undefined;
    const close = () => {
      for (const t of mic.getTracks()) t.stop();
      void audio?.close();
    };
    try {
      audio = new AudioContext({ sampleRate: 16_000 });
      await audio.audioWorklet.addModule('/recorder.js');
      const tap = new AudioWorkletNode(audio, 'tap');
      audio.createMediaStreamSource(mic).connect(tap);
      tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        micLevel.current = Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length);
        toWorker({ type: 'sound', samples: data }, [data.buffer]);
      };
    } catch (cause) {
      console.error(cause);
      close();
      setCall('off');
      setError("Voice couldn't start in this browser. You can type instead.");
      return false;
    }
    closeMic.current = close;
    localStorage.setItem(USED, '1');
    toWorker({ type: 'load' });
    return true;
  }, [getSpeaker, getWorker, toWorker]);

  const end = useCallback(() => {
    toWorker({ type: 'finish', keep: true });
    hangUp();
  }, [hangUp, toWorker]);

  /** Speaks each sentence as it arrives, so the reply starts before it is finished. */
  const feed = useCallback(
    (part: string, last = false, mood?: TutorMood) => {
      for (const s of reply.current.push(part, last)) getSpeaker().say(s, mood);
    },
    [getSpeaker],
  );
  const hush = useCallback(() => {
    reply.current = new SpokenReply();
    speaker.current?.hush();
  }, []);
  /** How loud each side is, from 0 to 1. */
  const micLoud = useCallback(() => Math.min(1, micLevel.current * 7), []);
  const loud = useCallback(() => Math.min(1, (speaker.current?.level() ?? 0) * 5.5), []);

  return {
    call,
    progress,
    error,
    speaking,
    hearing,
    caption,
    blocked,
    micLoud,
    loud,
    start,
    end,
    feed,
    hush,
    unlock: useCallback(() => void getSpeaker().unlock(), [getSpeaker]),
  };
}
