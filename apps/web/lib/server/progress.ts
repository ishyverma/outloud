import 'server-only';
import { and, count, eq, gt, hintsOpened, reviews, submissions } from '@outloud/db';
import { type Card, createEmptyCard, fsrs, Rating } from 'ts-fsrs';
import { db } from './db';

const scheduler = fsrs();
const HOUR = 3_600_000;

/** Struggle brings a problem back sooner. A clean first solve pushes it further out. */
export function gradeSolve(failedTries: number, hints: number) {
  if (hints >= 3) return Rating.Again;
  if (hints > 0 || failedTries >= 2) return Rating.Hard;
  return Rating.Good;
}

/** Safe to call more than once for the same submission. */
export async function recordSolve(sub: { id: string; learnerId: string; problemSlug: string }) {
  const key = and(eq(reviews.learnerId, sub.learnerId), eq(reviews.problemSlug, sub.problemSlug));
  const [old] = await db().select().from(reviews).where(key);
  const card = old ? (old.card as unknown as Card) : createEmptyCard();
  const last = card.last_review ? new Date(card.last_review) : new Date(0);
  // Solving again straight after a solve says nothing about long-term memory.
  if (old && (old.lastSubmissionId === sub.id || Date.now() - last.getTime() < 12 * HOUR)) return;

  const [[fails], [hints]] = await Promise.all([
    db()
      .select({ n: count() })
      .from(submissions)
      .where(
        and(
          eq(submissions.learnerId, sub.learnerId),
          eq(submissions.problemSlug, sub.problemSlug),
          eq(submissions.kind, 'submit'),
          gt(submissions.createdAt, last),
        ),
      ),
    db()
      .select({ n: count() })
      .from(hintsOpened)
      .where(
        and(
          eq(hintsOpened.learnerId, sub.learnerId),
          eq(hintsOpened.problemSlug, sub.problemSlug),
          gt(hintsOpened.openedAt, last),
        ),
      ),
  ]);
  const next = scheduler.next(
    card,
    new Date(),
    gradeSolve((fails?.n ?? 1) - 1, hints?.n ?? 0),
  ).card;
  const row = {
    card: next as unknown as Record<string, unknown>,
    due: next.due,
    lastSubmissionId: sub.id,
  };
  await db()
    .insert(reviews)
    .values({ learnerId: sub.learnerId, problemSlug: sub.problemSlug, ...row })
    .onConflictDoUpdate({ target: [reviews.learnerId, reviews.problemSlug], set: row });
}
