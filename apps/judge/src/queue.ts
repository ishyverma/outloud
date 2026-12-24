import type { Verdict } from '@outloud/problems';
import type { Sql } from 'postgres';
import { evaluate, type Work } from './evaluate.ts';
import type { Machine } from './sandbox.ts';

interface Job extends Work {
  id: string;
  attempts: number;
}

/**
 * Takes the oldest waiting job. SKIP LOCKED lets any number of workers, on any
 * number of machines, pull from the same table without ever taking the same row.
 * A job whose worker died becomes available again after two minutes.
 */
async function claim(sql: Sql): Promise<Job | undefined> {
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

async function finish(sql: Sql, job: Job, verdict: Verdict) {
  // As text first, because Drizzle turns off this client's own way of sending JSON.
  // Matching on attempts stops a slow worker overwriting the one that replaced it.
  await sql`
    update submissions
    set status = 'done', verdict = ${JSON.stringify(verdict)}::text::jsonb, finished_at = now()
    where id = ${job.id} and attempts = ${job.attempts}`;
}

const failed: Verdict = {
  status: 'judge-error',
  passed: 0,
  total: 0,
  message: 'The judge could not run this. Your code was not marked wrong. Try again.',
};

/** Judges the oldest waiting answer. Says false when nothing was waiting. */
export async function judgeNext(sql: Sql, open: () => Promise<Machine>): Promise<boolean> {
  const job = await claim(sql);
  if (!job) return false;
  const start = performance.now();
  let machine: Machine | undefined;
  let verdict = failed;
  if (job.attempts <= 3) {
    try {
      machine = await open();
      verdict = await evaluate(job, machine);
    } catch (e) {
      console.error(JSON.stringify({ level: 'error', submission: job.id, error: String(e) }));
    }
  }
  await finish(sql, job, verdict);
  const ms = Math.round(performance.now() - start);
  console.log(
    JSON.stringify({ submission: job.id, language: job.language, status: verdict.status, ms }),
  );
  // Shutting a machine down can take seconds, so the learner has their answer by now.
  await machine?.close();
  return true;
}
