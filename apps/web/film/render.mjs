// Draws the film frame by frame in a browser and packs it into videos.
//   node apps/web/film/render.mjs              every shape
//   node apps/web/film/render.mjs --at 4.5     one frame of each, to look at
// Needs ffmpeg, and Pip's lines from voice.mjs.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { captions, sound } from './sound.mjs';
import { AT, FPS, LENGTH, SHAPES } from './timeline.mjs';

const here = import.meta.dirname;
// The site plays the wide and square films. The tall one is for phones' video apps.
const out = path.join(here, '../public/film');
const only = process.argv.includes('--at')
  ? process.argv[process.argv.indexOf('--at') + 1].split(',').map(Number)
  : undefined;

const { outputFiles } = await build({
  entryPoints: [path.join(here, 'scene.tsx')],
  bundle: true,
  write: false,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  tsconfig: path.join(here, '../tsconfig.json'),
});
const font = async (f) =>
  `url(data:font/ttf;base64,${await readFile(path.join(here, 'fonts', f), 'base64')})`;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Bricolage;src:${await font('bricolage-800.ttf')};font-weight:800}
@font-face{font-family:Geist;src:${await font('geist-500.ttf')};font-weight:500}
*{box-sizing:border-box}body{margin:0}svg{display:block;width:100%;height:100%;overflow:visible}
</style><div id="film"></div><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`;
const { wav, level } = await sound();

const browser = await chromium.launch();
async function open(w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.error(e));
  await page.setContent(html);
  await page.evaluate(async (l) => {
    await Promise.all([
      document.fonts.load('800 20px Bricolage'),
      document.fonts.load('500 20px Geist'),
    ]);
    window.load(l);
  }, level);
  return page;
}
const run = async (args) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], {
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  return { p, done: once(p, 'close').then(([c]) => c && Promise.reject(new Error(`ffmpeg ${c}`))) };
};

await mkdir(out, { recursive: true });
const tmp = await mkdtemp(path.join(tmpdir(), 'film-'));
if (only) {
  for (const [name, w, h] of SHAPES) {
    const page = await open(w, h);
    for (const t of only) {
      await page.evaluate((x) => window.seek(x), t);
      await page.screenshot({ path: `${process.env.OUT ?? tmp}/${name}-${t}.png` });
    }
  }
  console.log(process.env.OUT ?? tmp);
} else {
  await writeFile(path.join(tmp, 'sound.wav'), wav);
  const PARTS = 3;
  const total = Math.round(LENGTH * FPS);
  // One shape at a time, so a small laptop keeps up.
  for (const [name, w, h] of SHAPES) {
    const parts = await Promise.all(
      Array.from({ length: PARTS }, async (_, k) => {
        const page = await open(w, h);
        const file = path.join(tmp, `${name}-${k}.mp4`);
        const { p, done } = await run(
          `-f image2pipe -c:v mjpeg -framerate ${FPS} -i - -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p ${file}`.split(
            ' ',
          ),
        );
        for (
          let i = Math.floor((total * k) / PARTS);
          i < Math.floor((total * (k + 1)) / PARTS);
          i++
        ) {
          await page.evaluate((x) => window.seek(x), i / FPS);
          const shot = await page.screenshot({ type: 'jpeg', quality: 96 });
          if (!p.stdin.write(shot)) await once(p.stdin, 'drain');
        }
        p.stdin.end();
        await done;
        await page.close();
        return file;
      }),
    );
    const list = path.join(tmp, `${name}.txt`);
    await writeFile(list, parts.map((f) => `file '${f}'`).join('\n'));
    const { p, done } = await run(
      `-f concat -safe 0 -i ${list} -i ${tmp}/sound.wav -vf scale=out_color_matrix=bt709:out_range=tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart -shortest ${name.endsWith('tall') ? here : out}/${name}.mp4`.split(
        ' ',
      ),
    );
    p.stdin.end();
    await done;
    console.log(name);
  }
  const page = await open(1920, 1080);
  await page.evaluate((x) => window.seek(x), AT.loud + 1.2);
  await page.screenshot({ path: `${out}/outloud.jpg`, type: 'jpeg', quality: 82 });
  await writeFile(path.join(out, 'outloud.vtt'), await captions());
}
await browser.close();
await rm(tmp, { recursive: true, force: true });
