import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { TextToAudioPipeline } from '@huggingface/transformers';
import { PACE, type TutorMood } from '../moods';
import { HttpError } from './http';

const MODEL = 'onnx-community/Supertonic-TTS-ONNX';
const VOICE = process.env.VOICE_NAME || 'F1';
const MAX_WAITING = 12;
const CACHE = path.join(process.cwd(), '../../.cache/voice');

interface Voice {
  speak: TextToAudioPipeline;
  style: Float32Array;
}
// Development reloads modules, and the model should survive that.
const shared = globalThis as { outloudVoice?: Promise<Voice>; outloudTurn?: Promise<unknown> };
let waiting = 0;

async function loadStyle() {
  const file = path.join(CACHE, `${path.basename(VOICE)}.bin`);
  let bytes = await readFile(file).catch(() => undefined);
  if (!bytes) {
    const res = await fetch(
      `https://huggingface.co/${MODEL}/resolve/main/voices/${path.basename(VOICE)}.bin`,
    );
    if (!res.ok) throw new Error(`There is no voice called ${VOICE}.`);
    bytes = Buffer.from(await res.arrayBuffer());
    await mkdir(CACHE, { recursive: true });
    await writeFile(file, bytes);
  }
  return new Float32Array(new Uint8Array(bytes).buffer);
}

/** A natural voice that runs on this server's processor. The first start downloads about 260 MB. */
function load(): Promise<Voice> {
  shared.outloudVoice ??= (async () => {
    const { env, pipeline } = await import('@huggingface/transformers');
    env.cacheDir = CACHE;
    const [speak, style] = await Promise.all([
      pipeline('text-to-speech', MODEL, { dtype: 'fp32', device: 'cpu' }),
      loadStyle(),
    ]);
    return { speak: speak as TextToAudioPipeline, style };
  })();
  shared.outloudVoice.catch((e) => {
    console.error('The voice could not load.', e);
    shared.outloudVoice = undefined;
  });
  return shared.outloudVoice;
}

/** Resolves when the voice is loaded, or fails quickly so the page can use the browser's voice. */
export async function voiceReady(ms = 4000): Promise<Voice> {
  if (process.env.VOICE === 'off') throw new HttpError(503, 'The natural voice is off.');
  const late = new Promise<never>((_, no) =>
    setTimeout(() => no(new HttpError(503, 'The voice is still loading.')), ms),
  );
  return Promise.race([load(), late]).catch((e) => {
    throw e instanceof HttpError ? e : new HttpError(503, 'The voice could not load.');
  });
}

/** One sentence as a WAV file. */
export async function speech(text: string, mood: TutorMood): Promise<Uint8Array<ArrayBuffer>> {
  const { speak, style } = await voiceReady();
  if (waiting >= MAX_WAITING) throw new HttpError(429, 'The voice is busy.');
  waiting++;
  // One at a time: the model already uses every core.
  const mine = (shared.outloudTurn ?? Promise.resolve()).then(() =>
    speak(text, { speaker_embeddings: style, num_inference_steps: 5, speed: PACE[mood] }),
  );
  shared.outloudTurn = mine.catch(() => {});
  try {
    const out = await mine;
    return wav(out.audio as Float32Array, out.sampling_rate);
  } finally {
    waiting--;
  }
}

function wav(samples: Float32Array, rate: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(bytes.buffer);
  const word = (at: number, s: string) => {
    for (let i = 0; i < 4; i++) bytes[at + i] = s.charCodeAt(i);
  };
  word(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  word(8, 'WAVE');
  word(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  word(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] as number));
    v.setInt16(44 + i * 2, s * 32_767, true);
  }
  return bytes;
}
