// Serves the speech runtime from our own origin, so no CDN script ever runs on the page.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const here = createRequire(import.meta.url);
const inTransformers = createRequire(here.resolve('@huggingface/transformers'));
const from = dirname(inTransformers.resolve('onnxruntime-web'));
const to = join(import.meta.dirname, '../public/ort');
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from)) {
  if (/^ort-wasm-simd-threaded(\.asyncify|\.jsep)?\.(mjs|wasm)$/.test(file)) {
    cpSync(join(from, file), join(to, file));
  }
}
