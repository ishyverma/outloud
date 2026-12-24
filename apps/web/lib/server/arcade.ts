import 'server-only';
import { and, count, eq, learners, plays, sql } from '@outloud/db';
import { allDone, chestsIn, pointsIn, questsOn, TOYS } from '../arcade/quests';
import { type GameId, roundsFor } from '../arcade/rounds';
import { db } from './db';
import { HttpError } from './http';
import { learnersDay, playsOf, streakOf } from './learning';

/** More than anyone plays by hand. */
const MOST_A_DAY = 200;

/** Quests, chests and today's mix, for the pages that show them. */
export async function arcadeState(me?: string) {
  const { today } = await learnersDay();
  const played = me ? await playsOf(me) : [];
  return {
    today,
    quests: questsOn(today, played),
    chests: chestsIn(played),
    mixed: played.some((p) => p.game === 'mix' && p.day === today),
    played: played.length,
  };
}

export interface Finished {
  points: number;
  streak: number;
  /** True for the first practice of the day, which is when the streak grows. */
  grew: boolean;
  shields: number;
  week: { day: string; active: boolean; saved: boolean }[];
  quests: ReturnType<typeof questsOn>;
  before: ReturnType<typeof questsOn>;
  /** How many days in a row they are going for. */
  goal?: number;
  /** Which toy came out, if this game finished the last quest of the day. */
  toy?: number;
}

/** Saves a finished game, and says what it earned. */
export async function finishGame(
  me: string,
  game: GameId,
  result: { right: number; combo: number; ms: number },
): Promise<Finished> {
  const total = roundsFor(game, 0).length;
  const right = Math.min(total, result.right);
  const { today } = await learnersDay();
  const [{ n } = { n: 0 }] = await db()
    .select({ n: count() })
    .from(plays)
    .where(and(eq(plays.learnerId, me), sql`${plays.at} > now() - interval '1 day'`));
  if (n >= MOST_A_DAY) throw new HttpError(429, 'That is plenty for one day. Come back tomorrow.');
  const [past, was, [row]] = await Promise.all([
    playsOf(me),
    streakOf(me),
    db().select({ goal: learners.goal }).from(learners).where(eq(learners.id, me)),
  ]);
  await db()
    .insert(plays)
    .values({
      learnerId: me,
      game,
      day: today,
      right,
      total,
      combo: Math.min(right, result.combo),
      ms: result.ms,
    });
  const now = [...past, { game, day: today, right, total, combo: Math.min(right, result.combo) }];
  const wins = await streakOf(me);
  const [before, quests] = [questsOn(today, past), questsOn(today, now)];
  const chest = allDone(quests) && !allDone(before);
  return {
    points: pointsIn({ right, total }),
    streak: wins.streak,
    grew: !was.week.at(-1)?.active,
    shields: wins.shields,
    week: wins.week,
    quests,
    before,
    goal: row?.goal ?? undefined,
    toy: chest ? (chestsIn(now) - 1) % TOYS.length : undefined,
  };
}
