// Draws the launch film frame by frame and packs it into videos.
//   node apps/web/film/launch/render.mjs <clips> <out>                 both shapes, a few minutes each
//   node apps/web/film/launch/render.mjs <clips> <out> --at 4.5,9      a few frames, to look at
//   node apps/web/film/launch/render.mjs <clips> <out> --sound         only the soundtrack
// Needs ffmpeg, Pip's lines from `voice.mjs launch`, and the recordings from clips.mjs.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import * as film from './timeline.mjs';

const { FPS, LENGTH, LINES } = film;
// SHAPE=launch-wide draws just that one.
const SHAPES = film.SHAPES.filter(([name]) => !process.env.SHAPE || name === process.env.SHAPE);

const here = import.meta.dirname;
const RATE = 44_100;
const [clips, out, flag, moments] = process.argv.slice(2);
if (!clips || !out) throw new Error('Say where the clips are and where the films should go.');
await mkdir(out, { recursive: true });
const tmp = await mkdtemp(path.join(tmpdir(), 'launch-'));

const { outputFiles } = await build({
  entryPoints: [path.join(here, 'scene.ts'), path.join(here, 'sound.ts')],
  bundle: true,
  write: false,
  outdir: tmp,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  tsconfig: path.join(here, '../../tsconfig.json'),
});
const font = async (f) =>
  `url(data:font/ttf;base64,${await readFile(path.join(here, '../fonts', f), 'base64')})`;
const code = (name) =>
  outputFiles.find((f) => f.path.endsWith(name)).text.replaceAll('</script', '<\\/script');
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Bricolage;src:${await font('bricolage-800.ttf')};font-weight:800}
@font-face{font-family:Geist;src:${await font('geist-500.ttf')};font-weight:500}
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#000}canvas{display:block}
</style><div id="film"></div><script>${code('scene.js')}</script><script>${code('sound.js')}</script>`;

// Pip's voice on one long track, and how loud it is on each frame.
const speech = new Float32Array(LENGTH * RATE);
for (const [name, at] of LINES) {
  const b = await readFile(path.join(here, 'voice', `${name}.wav`));
  for (let i = 0; i < (b.length - 44) / 2; i++) {
    const to = Math.round(at * RATE) + i;
    if (to < speech.length) speech[to] += b.readInt16LE(44 + i * 2) / 32_768;
  }
}
const level = Array.from({ length: LENGTH * FPS }, (_, f) => {
  const a = Math.floor((f / FPS) * RATE);
  let sum = 0;
  for (let i = a; i < a + 1024 && i < speech.length; i++) sum += speech[i] ** 2;
  return Math.min(1, Math.sqrt(sum / 1024) * 5);
});
const talking = level.map((_, i) => Math.max(...level.slice(Math.max(0, i - 14), i + 14)) > 0.05);

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
async function open(w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.error(e));
  // A laptop that sleeps halfway carries on where it was.
  page.setDefaultTimeout(0);
  // The page and the recordings come from one made-up address, so pictures may become textures.
  await page.route('http://film.local/**', (r) => {
    const at = new URL(r.request().url()).pathname;
    return at === '/'
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.fulfill({ path: path.join(path.resolve(clips), at.replace('/clips/', '')) });
  });
  await page.goto('http://film.local/');
  await page.evaluate(async (l) => {
    await window.load(l);
  }, level);
  return page;
}
const ffmpeg = (args) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], {
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  return { p, done: once(p, 'close').then(([c]) => c && Promise.reject(new Error(`ffmpeg ${c}`))) };
};

if (flag === '--at') {
  for (const [name, w, h] of SHAPES) {
    const page = await open(w, h);
    for (const t of moments.split(',').map(Number)) {
      await page.evaluate((x) => window.seek(x, 12), t);
      await page.screenshot({ path: path.join(out, `${name}-${t}.png`) });
    }
  }
} else {
  const page = await open(100, 100);
  const music = Buffer.from(
    await page.evaluate((q) => window.play(q), talking.map(Number)),
    'base64',
  );
  await page.close();
  const mix = Buffer.alloc(music.length);
  for (let i = 0; i < music.length / 2; i++) {
    const s = i >> 1;
    const end = Math.min(1, (speech.length - s) / (RATE * 0.6));
    const v = music.readInt16LE(i * 2) / 32_768 + speech[s] * 2.6;
    mix.writeInt16LE(Math.round(Math.tanh(v * 1.05) * end * 31_000), i * 2);
  }
  await writeFile(path.join(tmp, 'mix.pcm'), mix);
  const sound = path.join(out, 'launch.wav');
  const packed = ffmpeg(
    `-f s16le -ar ${RATE} -ac 2 -i ${tmp}/mix.pcm -af loudnorm=I=-14:TP=-1.2:LRA=9 -ar 48000 ${sound}`.split(
      ' ',
    ),
  );
  packed.p.stdin.end();
  await packed.done;
  // How many browsers draw at once. Use PARTS=1 when memory is short.
  const PARTS = Number(process.env.PARTS ?? 3);
  const total = Math.round(LENGTH * FPS);
  // One shape at a time, so a small laptop keeps up.
  for (const [name, w, h] of flag === '--sound' ? [] : SHAPES) {
    const parts = await Promise.all(
      Array.from({ length: PARTS }, async (_, k) => {
        const page = await open(w, h);
        const file = path.join(tmp, `${name}-${k}.mp4`);
        const { p, done } = ffmpeg(
          `-f image2pipe -c:v mjpeg -framerate ${FPS} -i - -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p ${file}`.split(
            ' ',
          ),
        );
        const [from, to] = [k, k + 1].map((x) => Math.floor((total * x) / PARTS));
        for (let i = from; i < to; i++) {
          await page.evaluate((x) => window.seek(x, 12), i / FPS);
          const shot = await page.screenshot({ type: 'jpeg', quality: 95 });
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
    const { p, done } = ffmpeg([
      ...['-f', 'concat', '-safe', '0', '-i', list, '-i', sound],
      ...'-vf scale=out_color_matrix=bt709:out_range=tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest'.split(
        ' ',
      ),
      path.join(out, `${name}.mp4`),
    ]);
    p.stdin.end();
    await done;
    console.log(name);
  }
}
await browser.close();
await rm(tmp, { recursive: true, force: true });
