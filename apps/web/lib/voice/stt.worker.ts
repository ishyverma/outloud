/// <reference lib="webworker" />
import {
  AutoModel,
  type AutomaticSpeechRecognitionPipeline,
  env,
  type PreTrainedModel,
  pipeline,
  Tensor,
} from '@huggingface/transformers';
import { soundsUnfinished } from './sentences';
import { FRAME, TurnTaker } from './turns';

env.allowLocalModels = false;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = `${self.location.origin}/ort/`;
  if (self.crossOriginIsolated)
    env.backends.onnx.wasm.numThreads = Math.min(4, Math.ceil(navigator.hardwareConcurrency / 2));
}

export type ToWorker =
  | { type: 'load' }
  | { type: 'sound'; samples: Float32Array }
  | { type: 'tutor'; talking: boolean }
  /** `keep` sends what was said so far. Without it, the words are dropped. */
  | { type: 'finish'; keep: boolean };
export type FromWorker =
  | { type: 'progress'; value: number }
  | { type: 'ready' }
  | { type: 'start' }
  | { type: 'caption'; text: string }
  /** Empty when the sound turned out not to be words. */
  | { type: 'turn'; text: string }
  | { type: 'error'; message: string };
// Idle threads would otherwise keep the processor busy between words.
const calm = { extra: { session: { intra_op: { allow_spinning: '0' } } } };
const tell = (m: FromWorker) => postMessage(m);

interface Ears {
  detect: PreTrainedModel;
  transcribe: AutomaticSpeechRecognitionPipeline;
}
let loading: Promise<Ears> | undefined;

/** Speech is turned into text on this device. The recording never leaves it. */
function load() {
  loading ??= (async () => {
    const files = new Map<string, { loaded: number; total: number }>();
    const progress_callback = (p: {
      status: string;
      file?: string;
      loaded?: number;
      total?: number;
    }) => {
      if (p.status !== 'progress' || !p.file) return;
      files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
      const all = [...files.values()];
      const total = all.reduce((s, f) => s + f.total, 0);
      // The first small files finish instantly and would show a false 100%.
      if (total > 15_000_000)
        tell({ type: 'progress', value: all.reduce((s, f) => s + f.loaded, 0) / total });
    };
    const [detect, transcribe] = await Promise.all([
      AutoModel.from_pretrained('onnx-community/silero-vad', {
        // @ts-expect-error This small model has no config file, so it is described here.
        config: { model_type: 'custom' },
        dtype: 'fp32',
        device: 'wasm',
        session_options: { ...calm, intraOpNumThreads: 1 },
      }),
      pipeline('automatic-speech-recognition', 'onnx-community/moonshine-base-ONNX', {
        dtype: 'q8',
        device: 'wasm',
        session_options: calm,
        progress_callback,
      }),
    ]);
    const ears = { detect, transcribe: transcribe as AutomaticSpeechRecognitionPipeline };
    // The first run is slow, so it happens before anyone is waiting.
    await ears.transcribe(new Float32Array(16_000));
    return ears;
  })();
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
}

const turn = new TurnTaker();
const rate = new Tensor('int64', [16_000n], []);
let memory = new Tensor('float32', new Float32Array(2 * 128), [2, 1, 128]);
/** Words from earlier parts of one long turn. */
let before = '';

async function words({ transcribe }: Ears) {
  const sound = turn.audio();
  const out = await transcribe(sound, {
    // Six words a second is faster than anyone talks. It stops the model repeating itself.
    max_new_tokens: Math.ceil((sound.length / 16_000) * 9) + 6,
  } as object);
  const heard = (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text)
    .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
    .trim();
  return `${before} ${/[a-z0-9]/i.test(heard) ? heard : ''}`.trim();
}

function done(text: string) {
  turn.reset();
  before = '';
  tell({ type: 'turn', text });
}

async function hear(ears: Ears, samples: Float32Array) {
  const { output, stateN } = await ears.detect({
    input: new Tensor('float32', samples, [1, FRAME]),
    sr: rate,
    state: memory,
  });
  memory = stateN;
  switch (turn.push(samples, output.data[0])) {
    case 'start':
      return tell({ type: 'start' });
    case 'caption':
      return tell({ type: 'caption', text: await words(ears) });
    case 'cut':
      before = await words(ears);
      turn.cut();
      return tell({ type: 'caption', text: before });
    case 'pause': {
      const text = await words(ears);
      if (!text || !soundsUnfinished(text)) return done(text);
      return tell({ type: 'caption', text });
    }
    case 'end':
      return done(await words(ears));
  }
}

async function handle(m: ToWorker) {
  const ears = await load();
  if (m.type === 'load') tell({ type: 'ready' });
  else if (m.type === 'sound') await hear(ears, m.samples);
  else if (m.type === 'tutor') turn.tutorTalking = m.talking;
  else if (turn.talking && m.keep) done(await words(ears));
  else {
    turn.reset();
    before = '';
  }
}

// One message at a time, in the order they were sent.
let last: Promise<unknown> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  last = last
    .then(() => handle(data))
    .catch((e) => tell({ type: 'error', message: String((e as Error)?.message ?? e) }));
};
