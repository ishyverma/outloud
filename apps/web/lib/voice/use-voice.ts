'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { speakable, takeSentences } from './sentences';

const RATE = 16_000;
const SILENCE_MS = 1600;
const MAX_MS = 90_000;
const LOUD = 0.012;

export type VoiceState = 'idle' | 'loading' | 'listening' | 'transcribing';

/** Loops small blocks of microphone samples back to the page. */
const RECORDER = `registerProcessor('tap', class extends AudioWorkletProcessor {
  process([input]) { if (input[0]) this.port.postMessage(input[0].slice()); return true; }
});`;

export function useVoice(onHeard: (text: string) => void) {
  const [state, setState] = useState<VoiceState>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const worker = useRef<Worker>(null);
  const stopMic = useRef<(keep: boolean) => void>(null);
  const heard = useRef(onHeard);
  const pending = useRef('');
  useEffect(() => {
    heard.current = onHeard;
  });

  const hush = useCallback(() => {
    pending.current = '';
    speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(
    () => () => {
      stopMic.current?.(false);
      worker.current?.terminate();
      speechSynthesis.cancel();
    },
    [],
  );

  const say = useCallback((text: string) => {
    const words = speakable(text);
    if (!words) return;
    const u = new SpeechSynthesisUtterance(words);
    u.lang = 'en-US';
    u.onstart = () => setSpeaking(true);
    u.onend = u.onerror = () => setSpeaking(speechSynthesis.pending);
    speechSynthesis.speak(u);
  }, []);

  /** Speaks each sentence as it arrives, so the reply starts before it is finished. */
  const feed = useCallback(
    (part: string, last = false) => {
      const { ready, rest } = takeSentences(pending.current + part + (last ? '\n' : ''));
      pending.current = last ? '' : rest;
      for (const s of ready) say(s);
    },
    [say],
  );

  const getWorker = useCallback(() => {
    if (!worker.current) {
      const w = new Worker(new URL('./stt.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }) => {
        if (data.type === 'progress') setProgress(data.value);
        else if (data.type === 'text') {
          setState('idle');
          if (data.text) heard.current(data.text);
          else setError("I didn't catch any words. Try again a little closer to the microphone.");
        } else if (data.type === 'error') {
          console.error(data.message);
          setState('idle');
          setError("Voice couldn't start in this browser. You can type instead.");
        }
      };
      worker.current = w;
    }
    return worker.current;
  }, []);

  const listen = useCallback(async () => {
    // Talking over the tutor stops it, as it would in a real conversation.
    hush();
    setError('');
    const w = getWorker();
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setError('Allow the microphone in your browser to talk, or type instead.');
      return;
    }
    // The model downloads while they talk, so the first turn isn't spent waiting.
    w.postMessage({ type: 'load' });
    const audio = new AudioContext({ sampleRate: RATE });
    const url = URL.createObjectURL(new Blob([RECORDER], { type: 'text/javascript' }));
    await audio.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const tap = new AudioWorkletNode(audio, 'tap');
    audio.createMediaStreamSource(mic).connect(tap);

    const blocks: Float32Array[] = [];
    const began = performance.now();
    let spoke = false;
    let lastLoud = began;
    let over = false;
    const stop = (keep: boolean) => {
      if (over) return;
      over = true;
      stopMic.current = null;
      for (const t of mic.getTracks()) t.stop();
      void audio.close();
      if (!keep || !spoke) {
        setState('idle');
        if (keep) setError("I couldn't hear anything. Check that the right microphone is on.");
        return;
      }
      const samples = new Float32Array(blocks.reduce((n, b) => n + b.length, 0));
      let at = 0;
      for (const b of blocks) {
        samples.set(b, at);
        at += b.length;
      }
      setState('transcribing');
      w.postMessage({ type: 'audio', samples }, [samples.buffer]);
    };
    stopMic.current = stop;
    setState('listening');
    let window: number[] = [];
    tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      blocks.push(data);
      window.push(data.reduce((s, x) => s + x * x, 0) / data.length);
      if (window.length < 12) return; // About a tenth of a second.
      const level = Math.sqrt(window.reduce((a, b) => a + b, 0) / window.length);
      window = [];
      const now = performance.now();
      if (level > LOUD) {
        spoke = true;
        lastLoud = now;
      }
      if (now - began > MAX_MS || (spoke ? now - lastLoud > SILENCE_MS : now - began > 8000))
        stop(true);
    };
  }, [getWorker, hush]);

  return {
    state,
    progress,
    error,
    speaking,
    listen,
    stop: useCallback(() => stopMic.current?.(true), []),
    feed,
    hush,
  };
}
