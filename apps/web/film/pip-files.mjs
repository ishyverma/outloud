// Writes Pip as plain SVG files, for share images, stickers, slides or print.
//   node apps/web/film/pip-files.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

const here = import.meta.dirname;
const { outputFiles } = await build({
  stdin: {
    contents: `
      import { createElement } from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      import { PipArt } from '../components/pip-art';
      import { FACES } from '../lib/moods';
      export const files = Object.keys(FACES).map((mood) => [
        mood,
        renderToStaticMarkup(createElement(PipArt, { id: 'pip', mood, mic: mood === 'cheer', title: 'Pip' })),
      ]);`,
    resolveDir: here,
    loader: 'tsx',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  jsx: 'automatic',
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire('/');",
  },
  tsconfig: path.join(here, '../tsconfig.json'),
});
const code = `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`;
const { files } = await import(code);
const out = path.join(here, '../public/pip');
await mkdir(out, { recursive: true });
for (const [mood, svg] of files) await writeFile(path.join(out, `${mood}.svg`), svg);
console.log(`${files.length} files in ${out}`);
