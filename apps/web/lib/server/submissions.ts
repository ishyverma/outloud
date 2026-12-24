import 'server-only';
import { and, count, eq, gt, ne, sql, submissions } from '@outloud/db';
import type { Language } from '@outloud/problems';
import { db } from './db';
import { HttpError } from './http';
import { judgeSoon } from './judge';

const MAX_WAITING_EACH = 3;
const MAX_PER_MINUTE = 20;
const MAX_WAITING_TOTAL = 300;

export async function enqueue(job: {
  learnerId: string;
  problemSlug: string;
  language: Language;
  source: string;
  kind: 'run' | 'submit';
  interviewId?: string;
  duelId?: string;
}): Promise<string> {
  const mine = eq(submissions.learnerId, job.learnerId);
  const [[waiting], [recent], [total]] = await Promise.all([
    db()
      .select({ n: count() })
      .from(submissions)
      .where(and(mine, ne(submissions.status, 'done'))),
    db()
      .select({ n: count() })
      .from(submissions)
      .where(and(mine, gt(submissions.createdAt, sql`now() - interval '1 minute'`))),
    db().select({ n: count() }).from(submissions).where(ne(submissions.status, 'done')),
  ]);
  if ((waiting?.n ?? 0) >= MAX_WAITING_EACH || (recent?.n ?? 0) >= MAX_PER_MINUTE) {
    throw new HttpError(429, 'That is a lot of runs at once. Wait a moment and try again.');
  }
  // Refusing early beats a queue that nobody reaches the end of.
  if ((total?.n ?? 0) >= MAX_WAITING_TOTAL) {
    throw new HttpError(503, 'The judge is busy. Your code is safe here. Try again in a minute.');
  }
  const [row] = await db().insert(submissions).values(job).returning({ id: submissions.id });
  if (!row) throw new Error('Could not save the submission');
  await db().execute(sql`select pg_notify('submission', '')`);
  judgeSoon();
  return row.id;
}
