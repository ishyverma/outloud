import 'server-only';
import { and, asc, desc, eq, interviews, reviews } from '@outloud/db';
import { getProblem, PROBLEMS } from '@outloud/problems';
import { db } from './db';
import { currentLearner } from './learner';

/** What the pages need to know about whoever is looking. */
export async function learningState() {
  const id = await currentLearner();
  const [cards, past] = id
    ? await Promise.all([
        db().select().from(reviews).where(eq(reviews.learnerId, id)).orderBy(asc(reviews.due)),
        db()
          .select()
          .from(interviews)
          .where(and(eq(interviews.learnerId, id)))
          .orderBy(desc(interviews.startedAt))
          .limit(20),
      ])
    : [[], []];
  const solved = new Set(cards.map((c) => c.problemSlug));
  const now = Date.now();
  const due = cards.filter((c) => c.due.getTime() <= now && getProblem(c.problemSlug));
  return { solved, due, upcoming: cards.filter((c) => c.due.getTime() > now), past };
}

export function nextProblem(state: { solved: Set<string>; due: { problemSlug: string }[] }) {
  const review = state.due[0] && getProblem(state.due[0].problemSlug);
  if (review) return { problem: review, reason: 'Time to review this one' };
  const fresh = PROBLEMS.find((p) => !state.solved.has(p.slug));
  return {
    problem: fresh ?? (PROBLEMS[0] as (typeof PROBLEMS)[number]),
    reason: state.solved.size ? 'Next up' : 'A good first problem',
  };
}
