/// <reference lib="webworker" />
import { type AutomaticSpeechRecognitionPipeline, env, pipeline } from '@huggingface/transformers';

env.allowLocalModels = false;
if (env.backends.onnx.wasm) env.backends.onnx.wasm.wasmPaths = `${self.location.origin}/ort/`;

let loading: Promise<AutomaticSpeechRecognitionPipeline> | undefined;

/** Speech is turned into text on this device. The recording never leaves it. */
function load() {
  loading ??= (async () => {
    const files = new Map<string, { loaded: number; total: number }>();
    return (await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base.en', {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (p) => {
        if (p.status !== 'progress') return;
        files.set(p.file, { loaded: p.loaded, total: p.total });
        const all = [...files.values()];
        const total = all.reduce((s, f) => s + f.total, 0);
        // The first small files finish instantly and would show a false 100%.
        if (total > 5_000_000)
          postMessage({ type: 'progress', value: all.reduce((s, f) => s + f.loaded, 0) / total });
      },
    })) as AutomaticSpeechRecognitionPipeline;
  })();
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
}

self.onmessage = async (
  e: MessageEvent<{ type: 'load' } | { type: 'audio'; samples: Float32Array }>,
) => {
  try {
    const transcribe = await load();
    if (e.data.type === 'load') return postMessage({ type: 'ready' });
    const out = await transcribe(e.data.samples, { chunk_length_s: 30, stride_length_s: 5 });
    const text = (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text).trim();
    // Whisper writes notes such as [BLANK_AUDIO] or (music) when nobody is speaking.
    postMessage({ type: 'text', text: text.replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim() });
  } catch (err) {
    postMessage({ type: 'error', message: String((err as Error)?.message ?? err) });
  }
};
