import postgres from 'postgres';
import { inDocker, removeStrays } from './docker.ts';
import { judgeNext } from './queue.ts';

const url = process.env.JUDGE_DATABASE_URL;
if (!url) throw new Error('Set JUDGE_DATABASE_URL. Copy .env.example to .env to start.');
const slots = Number(process.env.JUDGE_CONCURRENCY ?? 2);
const sql = postgres(url, { max: slots + 1 });

let stopping = false;
let wake: () => void = () => {};
const idle = () =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 1000);
    wake = () => {
      clearTimeout(timer);
      resolve();
    };
  });

async function work() {
  while (!stopping) {
    try {
      if (!(await judgeNext(sql, inDocker))) await idle();
    } catch (e) {
      console.error(JSON.stringify({ level: 'error', error: String(e) }));
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    stopping = true;
    wake();
  });
}

// Skipped when several workers share a Docker host, or they would remove each other's work.
if (process.env.JUDGE_SHARED_HOST !== '1') await removeStrays();
await sql.listen('submission', () => wake());
console.log(JSON.stringify({ message: 'judge ready', slots }));
await Promise.all(Array.from({ length: slots }, work));
await sql.end();
