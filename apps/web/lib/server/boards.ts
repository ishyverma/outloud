import 'server-only';
import {
  and,
  count,
  dailyRuns,
  desc,
  duelPlayers,
  duels,
  eq,
  type GameMode,
  interviews,
  learners,
  ratings,
  reviews,
  sprints,
  sql,
  user,
} from '@outloud/db';
import { leagueOf, START_RATING, utcDay } from '../game';
import { db } from './db';
import { nameOf } from './learner';

export interface BoardRow {
  rank: number;
  id: string;
  name: string;
  image?: string | null;
  value: number;
  detail?: string;
}

const who = {
  id: learners.id,
  name: learners.name,
  userName: user.name,
  image: user.image,
};
const person = (r: {
  id: string;
  name: string | null;
  userName: string | null;
  image: string | null;
}) => ({
  id: r.id,
  name: nameOf(r),
  image: r.image,
});

/** The top of one board, and where the viewer stands on it. */
export async function board(
  kind: GameMode | 'sprint' | 'daily',
  me?: string,
  limit = 50,
): Promise<{ list: BoardRow[]; mine?: BoardRow }> {
  if (kind === 'pattern' || kind === 'code') {
    const rows = await db()
      .select({ ...who, value: ratings.rating, games: ratings.games })
      .from(ratings)
      .innerJoin(learners, eq(learners.id, ratings.learnerId))
      .leftJoin(user, eq(user.id, learners.userId))
      .where(and(eq(ratings.mode, kind), sql`${ratings.games} > 0`))
      .orderBy(desc(ratings.rating), ratings.updatedAt)
      .limit(limit);
    const list: BoardRow[] = rows.map((r, i) => ({
      rank: i + 1,
      ...person(r),
      value: r.value,
      detail: `${r.games} ${r.games === 1 ? 'game' : 'games'}`,
    }));
    let mine: BoardRow | undefined = list.find((r) => r.id === me);
    if (me && !mine) {
      const [r] = await db()
        .select({ rating: ratings.rating })
        .from(ratings)
        .where(and(eq(ratings.learnerId, me), eq(ratings.mode, kind)));
      if (r) {
        const [{ n } = { n: 0 }] = await db()
          .select({ n: count() })
          .from(ratings)
          .where(
            and(
              eq(ratings.mode, kind),
              sql`${ratings.games} > 0`,
              sql`${ratings.rating} > ${r.rating}`,
            ),
          );
        mine = { rank: n + 1, id: me, name: 'You', value: r.rating };
      }
    }
    return { list, mine };
  }
  if (kind === 'sprint') {
    // Each person's best sprint today.
    const best = db()
      .selectDistinctOn([sprints.learnerId], {
        learnerId: sprints.learnerId,
        score: sprints.score,
        at: sprints.startedAt,
      })
      .from(sprints)
      .where(
        sql`${sprints.beats} is null and ${sprints.startedAt} >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'`,
      )
      .orderBy(sprints.learnerId, desc(sprints.score), sprints.startedAt)
      .as('best');
    const rows = await db()
      .select({ ...who, value: best.score })
      .from(best)
      .innerJoin(learners, eq(learners.id, best.learnerId))
      .leftJoin(user, eq(user.id, learners.userId))
      .where(sql`${best.score} > 0`)
      .orderBy(desc(best.score), best.at)
      .limit(limit);
    const list = rows.map((r, i) => ({ rank: i + 1, ...person(r), value: r.value }));
    return { list, mine: list.find((r) => r.id === me) };
  }
  const rows = await db()
    .select({ ...who, value: dailyRuns.ms })
    .from(dailyRuns)
    .innerJoin(learners, eq(learners.id, dailyRuns.learnerId))
    .leftJoin(user, eq(user.id, learners.userId))
    .where(and(eq(dailyRuns.day, utcDay()), sql`${dailyRuns.ms} is not null`))
    .orderBy(dailyRuns.ms)
    .limit(limit);
  const list = rows.map((r, i) => ({ rank: i + 1, ...person(r), value: r.value ?? 0 }));
  return { list, mine: list.find((r) => r.id === me) };
}

/** Numbers for the front page. All real, all from today. */
export async function today() {
  const [[d] = [], [s] = [], [p] = []] = await Promise.all([
    db()
      .select({ n: count() })
      .from(duels)
      .where(
        sql`${duels.createdAt} >= date_trunc('day', now() at time zone 'utc') at time zone 'utc' and ${duels.status} = 'done'`,
      ),
    db()
      .select({ n: count() })
      .from(dailyRuns)
      .where(and(eq(dailyRuns.day, utcDay()), sql`${dailyRuns.ms} is not null`)),
    db()
      .select({ n: sql<number>`count(distinct ${duelPlayers.learnerId})`.mapWith(Number) })
      .from(duelPlayers)
      .innerJoin(duels, eq(duels.id, duelPlayers.duelId))
      .where(sql`${duels.createdAt} > now() - interval '1 day'`),
  ]);
  return { duels: d?.n ?? 0, dailySolved: s?.n ?? 0, players: p?.n ?? 0 };
}

export async function ratingsOf(id?: string) {
  const rows = id ? await db().select().from(ratings).where(eq(ratings.learnerId, id)) : [];
  const of = (mode: GameMode) => {
    const r = rows.find((x) => x.mode === mode);
    const rating = r?.rating ?? START_RATING;
    return {
      rating,
      best: r?.best ?? START_RATING,
      games: r?.games ?? 0,
      wins: r?.wins ?? 0,
      league: leagueOf(rating),
    };
  };
  return { pattern: of('pattern'), code: of('code') };
}

export async function recentDuels(id: string, limit = 8) {
  const mine = await db()
    .select({
      id: duels.id,
      mode: duels.mode,
      winner: duels.winner,
      at: duels.createdAt,
      bot: duels.bot,
      before: duelPlayers.ratingBefore,
      after: duelPlayers.ratingAfter,
    })
    .from(duelPlayers)
    .innerJoin(duels, eq(duels.id, duelPlayers.duelId))
    .where(and(eq(duelPlayers.learnerId, id), eq(duels.status, 'done')))
    .orderBy(desc(duels.createdAt))
    .limit(limit);
  const others = mine.length
    ? await db()
        .select({ duelId: duelPlayers.duelId, ...who })
        .from(duelPlayers)
        .innerJoin(learners, eq(learners.id, duelPlayers.learnerId))
        .leftJoin(user, eq(user.id, learners.userId))
        .where(
          and(
            sql`${duelPlayers.duelId} in ${mine.map((m) => m.id)}`,
            sql`${duelPlayers.learnerId} <> ${id}`,
          ),
        )
    : [];
  return mine.map((m) => {
    const o = others.find((x) => x.duelId === m.id);
    return {
      id: m.id,
      mode: m.mode,
      at: m.at,
      result:
        m.winner === null
          ? ('draw' as const)
          : m.winner === id
            ? ('win' as const)
            : ('loss' as const),
      change: m.after == null ? 0 : m.after - m.before,
      opponent: o ? person(o).name : (m.bot?.name ?? 'Someone'),
    };
  });
}

export interface Badge {
  id: string;
  name: string;
  about: string;
  icon: 'solve' | 'streak' | 'duel' | 'sprint' | 'daily' | 'league' | 'interview';
  earned: boolean;
}

/** Everything a person has earned. Worked out from what they did, so nothing can drift. */
export async function badges(
  id: string | undefined,
  facts: { solved: number; longestStreak: number },
): Promise<Badge[]> {
  const [wins, sprintBest, dailies, best, interviewed] = id
    ? await Promise.all([
        db()
          .select({ n: count() })
          .from(duels)
          .where(eq(duels.winner, id))
          .then(([r]) => r?.n ?? 0),
        db()
          .select({ n: sql<number>`coalesce(max(${sprints.score}), 0)`.mapWith(Number) })
          .from(sprints)
          .where(and(eq(sprints.learnerId, id), sql`${sprints.beats} is null`))
          .then(([r]) => r?.n ?? 0),
        db()
          .select({ n: count() })
          .from(dailyRuns)
          .where(and(eq(dailyRuns.learnerId, id), sql`${dailyRuns.ms} is not null`))
          .then(([r]) => r?.n ?? 0),
        db()
          .select({ n: sql<number>`coalesce(max(${ratings.best}), 0)`.mapWith(Number) })
          .from(ratings)
          .where(eq(ratings.learnerId, id))
          .then(([r]) => r?.n ?? 0),
        db()
          .select({ n: count() })
          .from(interviews)
          .where(and(eq(interviews.learnerId, id), sql`${interviews.report} is not null`))
          .then(([r]) => r?.n ?? 0),
      ])
    : [0, 0, 0, 0, 0];
  const b = (
    id: string,
    name: string,
    about: string,
    icon: Badge['icon'],
    earned: boolean,
  ): Badge => ({
    id,
    name,
    about,
    icon,
    earned,
  });
  return [
    b('first-solve', 'First solve', 'Solve any problem', 'solve', facts.solved >= 1),
    b('ten-solves', 'Ten down', 'Solve 10 problems', 'solve', facts.solved >= 10),
    b('fifty-solves', 'Half century', 'Solve 50 problems', 'solve', facts.solved >= 50),
    b('streak-3', 'On a roll', 'Practise 3 days in a row', 'streak', facts.longestStreak >= 3),
    b('streak-7', 'Week strong', 'Practise 7 days in a row', 'streak', facts.longestStreak >= 7),
    b('streak-30', 'Unstoppable', 'Practise 30 days in a row', 'streak', facts.longestStreak >= 30),
    b('first-win', 'First win', 'Win a duel', 'duel', wins >= 1),
    b('ten-wins', 'Duelist', 'Win 10 duels', 'duel', wins >= 10),
    b('sprint-10', 'Quick eye', 'Score 10 in a sprint', 'sprint', sprintBest >= 10),
    b('sprint-20', 'Pattern sense', 'Score 20 in a sprint', 'sprint', sprintBest >= 20),
    b('daily', 'Daily habit', 'Solve a daily problem', 'daily', dailies >= 1),
    b('daily-10', 'Regular', 'Solve 10 daily problems', 'daily', dailies >= 10),
    b('gold', 'Gold', 'Reach Gold in any duel', 'league', best >= 1300),
    b('diamond', 'Diamond', 'Reach Diamond in any duel', 'league', best >= 1700),
    b('interview', 'Interview ready', 'Finish a mock interview', 'interview', interviewed >= 1),
  ];
}

export async function solvedCount(id?: string) {
  if (!id) return 0;
  const [r] = await db().select({ n: count() }).from(reviews).where(eq(reviews.learnerId, id));
  return r?.n ?? 0;
}
