import 'server-only';
import {
  and,
  asc,
  desc,
  eq,
  hintsOpened,
  interviews,
  learners,
  plays,
  reviews,
  sql,
} from '@outloud/db';
import { getProblem, PATTERNS, PROBLEMS } from '@outloud/problems';
import { cookies } from 'next/headers';
import { type Played, pointsIn } from '../arcade/quests';
import { isGame } from '../arcade/rounds';
import { type Day, pointsFor, streaks, weekOf } from '../wins';
import { db } from './db';
import { currentLearner } from './learner';

/** The learner's time zone, and what day it is there. */
export async function learnersDay() {
  let zone = (await cookies()).get('tz')?.value ?? 'UTC';
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
  } catch {
    zone = 'UTC';
  }
  return { zone, today: new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date()) };
}

/** The days this learner talked to Pip, ran code or played, in their own time zone. */
async function activeDays(id: string): Promise<{ days: Set<Day>; today: Day }> {
  const { zone, today } = await learnersDay();
  const rows = await db().execute<{ day: string }>(sql`
    select distinct to_char(created_at at time zone ${zone}, 'YYYY-MM-DD') as day from (
      select created_at from submissions where learner_id = ${id}
      union all
      select created_at from messages where learner_id = ${id} and role = 'learner'
      union all
      select at from answers where learner_id = ${id}
      union all
      select at from plays where learner_id = ${id}
    ) t`);
  return { days: new Set([...rows].map((r) => r.day)), today };
}

/** Everything the streak page shows. */
export async function calendarOf(id?: string) {
  if (!id) {
    const { today } = await learnersDay();
    const none = new Set<Day>();
    return { today, days: none, ...streaks(none, today), goal: undefined };
  }
  const [{ days, today }, [row]] = await Promise.all([
    activeDays(id),
    db().select({ goal: learners.goal }).from(learners).where(eq(learners.id, id)),
  ]);
  return { today, days, ...streaks(days, today), goal: row?.goal ?? undefined };
}

/** The streak, its shields and the last seven days. */
export async function streakOf(id: string) {
  const { days, today } = await activeDays(id);
  const { streak, longest, shields, saved } = streaks(days, today);
  return { streak, longest, shields, week: weekOf(days, today, saved) };
}

/** Every little game this learner finished. */
export async function playsOf(id: string): Promise<Played[]> {
  const rows = await db()
    .select({
      game: plays.game,
      day: plays.day,
      right: plays.right,
      total: plays.total,
      combo: plays.combo,
    })
    .from(plays)
    .where(eq(plays.learnerId, id))
    .orderBy(asc(plays.at));
  return rows.flatMap((r) => (isGame(r.game) ? [{ ...r, game: r.game }] : []));
}

/** What the pages need to know about whoever is looking. */
export async function learningState() {
  const id = await currentLearner();
  const [cards, past, opened, active, played] = id
    ? await Promise.all([
        db().select().from(reviews).where(eq(reviews.learnerId, id)).orderBy(asc(reviews.due)),
        db()
          .select()
          .from(interviews)
          .where(and(eq(interviews.learnerId, id)))
          .orderBy(desc(interviews.startedAt))
          .limit(20),
        db().select().from(hintsOpened).where(eq(hintsOpened.learnerId, id)),
        streakOf(id),
        playsOf(id),
      ])
    : [[], [], [], { streak: 0, longest: 0, shields: 1, week: [] }, []];
  const solved = new Set(cards.map((c) => c.problemSlug));
  const now = Date.now();
  const due = cards.filter((c) => c.due.getTime() <= now && getProblem(c.problemSlug));
  const solving = cards.reduce((sum, c) => {
    const p = getProblem(c.problemSlug);
    const hints = opened.filter((h) => h.problemSlug === c.problemSlug);
    return p ? sum + pointsFor(p.difficulty, Math.max(0, ...hints.map((h) => h.level))) : sum;
  }, 0);
  const wins = {
    points: solving + played.reduce((sum, p) => sum + pointsIn(p), 0),
    ...active,
  };
  return { wins, solved, due, upcoming: cards.filter((c) => c.due.getTime() > now), past };
}

const LEVELS = ['Easy', 'Medium', 'Hard'];
/** Easy before hard and, within a level, one pattern at a time. */
const START = 'same-ticket-twice';
const PATH = [...PROBLEMS].sort(
  (a, b) =>
    Number(b.slug === START) - Number(a.slug === START) ||
    LEVELS.indexOf(a.difficulty) - LEVELS.indexOf(b.difficulty) ||
    PATTERNS.indexOf(a.pattern) - PATTERNS.indexOf(b.pattern),
);

export function nextProblem(
  state: { solved: Set<string>; due: { problemSlug: string }[] },
  after?: string,
) {
  const again = state.due.find((d) => d.problemSlug !== after);
  const review = again && getProblem(again.problemSlug);
  if (review) return { problem: review, reason: 'Time to review this one' };
  const fresh = PATH.find((p) => p.slug !== after && !state.solved.has(p.slug));
  return {
    problem: fresh ?? (PATH[0] as (typeof PATH)[number]),
    reason: state.solved.size ? 'Next up' : 'A good first problem',
  };
}
