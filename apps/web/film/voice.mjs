// Records Pip's lines with the site's own voice. Needs `pnpm dev` running.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// The film in this folder, or `launch` for the launch film.
const folder = path.join(import.meta.dirname, process.argv[2] ?? '');
const { LINES } = await import(path.join(folder, 'timeline.mjs'));

const site = process.env.SITE ?? 'http://127.0.0.1:3100';
const out = path.join(folder, 'voice');
await mkdir(out, { recursive: true });
const json = { 'content-type': 'application/json', origin: site };
// The voice only speaks to someone with a game or a lesson open, so start one and delete it after.
const start = await fetch(`${site}/api/sprints`, { method: 'POST', headers: json, body: '{}' });
const cookie = start.headers
  .getSetCookie()
  .map((c) => c.split(';')[0])
  .join('; ');
const headers = { ...json, cookie };
try {
  while (!(await (await fetch(`${site}/api/speech`, { headers })).json()).ready);
  for (const [name, , text, mood] of LINES) {
    const r = await fetch(`${site}/api/speech`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text, mood }),
    });
    if (!r.ok) throw new Error(`${name}: ${r.status} ${await r.text()}`);
    await writeFile(path.join(out, `${name}.wav`), Buffer.from(await r.arrayBuffer()));
  }
} finally {
  await fetch(`${site}/api/me`, { method: 'DELETE', headers });
}
