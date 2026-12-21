import type { Language, Verdict } from '@outloud/problems';
import postgres from 'postgres';
import { evaluate } from './evaluate.ts';
import { removeStrays } from './sandbox.ts';

const url = process.env.JUDGE_DATABASE_URL;
if (!url) throw new Error('Set JUDGE_DATABASE_URL. Copy .env.example to .env to start.');
const slots = Number(process.env.JUDGE_CONCURRENCY ?? 2);
const sql = postgres(url, { max: slots + 1 });

interface Job {
  id: string;
  problemSlug: string;
  language: Language;
  source: string;
  kind: 'run' | 'submit';
  attempts: number;
}

/**
 * Takes the oldest waiting job. SKIP LOCKED lets any number of workers, on any
 * number of machines, pull from the same table without ever taking the same row.
 * A job whose worker died becomes available again after two minutes.
 */
async function claim(): Promise<Job | undefined> {
  const [job] = await sql<Job[]>`
    update submissions
    set status = 'running', claimed_at = now(), attempts = attempts + 1
    where id = (
      select id from submissions
      where status = 'queued'
         or (status = 'running' and claimed_at < now() - interval '2 minutes')
      order by created_at
      for update skip locked
      limit 1
    )
    returning id, problem_slug as "problemSlug", language, source, kind, attempts`;
  return job;
}

async function finish(job: Job, verdict: Verdict) {
  // Matching on attempts stops a slow worker overwriting the one that replaced it.
  await sql`
    update submissions
    set status = 'done', verdict = ${sql.json(verdict as never)}, finished_at = now()
    where id = ${job.id} and attempts = ${job.attempts}`;
}

const failed: Verdict = {
  status: 'judge-error',
  passed: 0,
  total: 0,
  message: 'The judge could not run this. Your code was not marked wrong. Try again.',
};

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
      const job = await claim();
      if (!job) {
        await idle();
        continue;
      }
      const start = performance.now();
      const verdict =
        job.attempts > 3
          ? failed
          : await evaluate(job).catch((e) => {
              console.error(
                JSON.stringify({ level: 'error', submission: job.id, error: String(e) }),
              );
              return failed;
            });
      await finish(job, verdict);
      const ms = Math.round(performance.now() - start);
      console.log(
        JSON.stringify({ submission: job.id, language: job.language, status: verdict.status, ms }),
      );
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
