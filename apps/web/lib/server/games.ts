import 'server-only';
import {
  and,
  answers,
  asc,
  type Bot,
  dailyRuns,
  desc,
  duelPlayers,
  duels,
  eq,
  type GameMode,
  inArray,
  isNull,
  learners,
  queue,
  ratings,
  sprints,
  sql,
  submissions,
  user,
} from '@outloud/db';
import { getProblem, type Verdict } from '@outloud/problems';
import {
  botName,
  botScore,
  COUNTDOWN_MS,
  codeBot,
  codeDuelMs,
  PATTERN_MS,
  patternBot,
  rate,
  SPRINT_MISSES,
  SPRINT_MS,
  START_RATING,
  utcDay,
  WRONG_PAUSE_MS,
} from '../game';
import { db } from './db';
import { HttpError } from './http';
import { nameOf } from './learner';
import { publish } from './live';
import { dailyProblem, duelProblem } from './picks';
import { ask, newRounds, type Question } from './rounds';

/** Enough that nobody runs out in a minute. */
export const DUEL_QUESTIONS = 40;
const SPRINT_QUESTIONS = 60;

type Tx = Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export async function ratingOf(
  learnerId: string,
  mode: GameMode,
  tx: Tx | ReturnType<typeof db> = db(),
) {
  const [r] = await tx
    .select()
    .from(ratings)
    .where(and(eq(ratings.learnerId, learnerId), eq(ratings.mode, mode)));
  return r ?? { rating: START_RATING, games: 0, wins: 0, best: START_RATING };
}

async function create(
  tx: Tx,
  mode: GameMode,
  players: { id: string; rating: number }[],
  options: { bot?: boolean; invite?: string } = {},
) {
  const seed = newSeed();
  const average = players.reduce((s, p) => s + p.rating, 0) / players.length;
  const problem = mode === 'code' ? duelProblem(seed, average) : undefined;
  let bot: Bot | undefined;
  if (options.bot) {
    // Close to the player, so a game against the bot is worth playing.
    const rating = Math.round(average + ((seed % 101) - 50));
    bot =
      mode === 'pattern'
        ? { name: botName(seed), rating, answers: patternBot(rating, seed) }
        : {
            name: botName(seed),
            rating,
            solvesAt: codeBot(rating, seed, problem?.difficulty ?? 'Easy'),
          };
  }
  const waiting = Boolean(options.invite);
  const start = new Date(Date.now() + COUNTDOWN_MS);
  const length = mode === 'pattern' ? PATTERN_MS : codeDuelMs(problem?.difficulty ?? 'Easy');
  const [d] = await tx
    .insert(duels)
    .values({
      mode,
      seed,
      problemSlug: problem?.slug,
      bot,
      invite: options.invite,
      status: waiting ? 'waiting' : 'live',
      startedAt: waiting ? null : start,
      endsAt: waiting ? null : new Date(start.getTime() + length),
    })
    .returning({ id: duels.id });
  if (!d) throw new Error('Could not create a duel');
  await tx
    .insert(duelPlayers)
    .values(
      players.map((p, seat) => ({ duelId: d.id, learnerId: p.id, seat, ratingBefore: p.rating })),
    );
  return d.id;
}

/** A duel this learner was put into in the last minute, by matchmaking. */
async function justMatched(tx: Tx | ReturnType<typeof db>, learnerId: string, mode: GameMode) {
  const [row] = await tx
    .select({ id: duels.id })
    .from(duelPlayers)
    .innerJoin(duels, eq(duels.id, duelPlayers.duelId))
    .where(
      and(
        eq(duelPlayers.learnerId, learnerId),
        eq(duels.mode, mode),
        eq(duels.status, 'live'),
        isNull(duels.bot),
        isNull(duels.invite),
        sql`${duels.createdAt} > now() - interval '1 minute'`,
      ),
    )
    .orderBy(desc(duels.createdAt))
    .limit(1);
  return row?.id;
}

/** Joins the queue, or starts a duel with whoever has waited longest at a similar rating. */
export async function findMatch(learnerId: string, mode: GameMode) {
  void sweep();
  const { rating } = await ratingOf(learnerId, mode);
  const out = await db().transaction(async (tx) => {
    await tx.delete(queue).where(eq(queue.learnerId, learnerId));
    await tx.delete(queue).where(sql`${queue.joinedAt} < now() - interval '30 seconds'`);
    // The longer someone waits, the wider the rating gap they accept.
    const [other] = await tx
      .select()
      .from(queue)
      .where(
        and(
          eq(queue.mode, mode),
          sql`abs(${queue.rating} - ${rating}) <= 250 + extract(epoch from now() - ${queue.joinedAt}) * 25`,
        ),
      )
      .orderBy(asc(queue.joinedAt))
      .limit(1)
      .for('update', { skipLocked: true });
    if (!other) {
      await tx.insert(queue).values({ learnerId, mode, rating });
      return { waiting: true as const };
    }
    await tx.delete(queue).where(eq(queue.learnerId, other.learnerId));
    const duel = await create(tx, mode, [
      { id: other.learnerId, rating: other.rating },
      { id: learnerId, rating },
    ]);
    return { duel, other: other.learnerId };
  });
  if ('duel' in out && out.other)
    await publish(`learner:${out.other}`, { type: 'matched', duel: out.duel });
  return 'duel' in out ? { duel: out.duel } : out;
}

export async function waitingFor(learnerId: string, mode: GameMode) {
  const [inQueue] = await db().select().from(queue).where(eq(queue.learnerId, learnerId));
  if (inQueue) return { waiting: true as const };
  const duel = await justMatched(db(), learnerId, mode);
  return duel ? { duel } : { waiting: false as const };
}

export async function leaveQueue(learnerId: string) {
  await db().delete(queue).where(eq(queue.learnerId, learnerId));
}

/** Nobody came, so play the bot. If someone matched us meanwhile, that game wins. */
export async function playBot(learnerId: string, mode: GameMode) {
  const { rating } = await ratingOf(learnerId, mode);
  return db().transaction(async (tx) => {
    const left = await tx.delete(queue).where(eq(queue.learnerId, learnerId)).returning();
    if (!left.length) {
      const matched = await justMatched(tx, learnerId, mode);
      if (matched) return matched;
    }
    return create(tx, mode, [{ id: learnerId, rating }], { bot: true });
  });
}

export async function invite(learnerId: string, mode: GameMode) {
  const { rating } = await ratingOf(learnerId, mode);
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) =>
    'abcdefghjkmnpqrstuvwxyz23456789'.charAt(b % 31),
  ).join('');
  return db().transaction((tx) => create(tx, mode, [{ id: learnerId, rating }], { invite: code }));
}

export async function acceptInvite(code: string, learnerId: string) {
  const out = await db().transaction(async (tx) => {
    const [d] = await tx.select().from(duels).where(eq(duels.invite, code)).for('update');
    if (!d) throw new HttpError(404, 'That challenge link does not work.');
    const players = await tx.select().from(duelPlayers).where(eq(duelPlayers.duelId, d.id));
    if (players.some((p) => p.learnerId === learnerId)) return { id: d.id, started: false };
    if (d.status !== 'waiting') throw new HttpError(409, 'Someone already took this challenge.');
    if (Date.now() - d.createdAt.getTime() > 3_600_000)
      throw new HttpError(410, 'This challenge has expired. Ask for a new link.');
    const { rating } = await ratingOf(learnerId, d.mode, tx);
    const start = new Date(Date.now() + COUNTDOWN_MS);
    const level = d.problemSlug ? getProblem(d.problemSlug)?.difficulty : undefined;
    const length = d.mode === 'pattern' ? PATTERN_MS : codeDuelMs(level ?? 'Easy');
    await tx
      .update(duels)
      .set({ status: 'live', startedAt: start, endsAt: new Date(start.getTime() + length) })
      .where(eq(duels.id, d.id));
    await tx.insert(duelPlayers).values({ duelId: d.id, learnerId, seat: 1, ratingBefore: rating });
    return { id: d.id, started: true };
  });
  if (out.started) await publish(`duel:${out.id}`, { type: 'start' });
  return out.id;
}

const rel = (d: { startedAt: Date | null }, at: Date | null | undefined) =>
  at && d.startedAt ? at.getTime() - d.startedAt.getTime() : undefined;

/** Ends a duel whose result is decided, once, and moves the ratings. Safe to call anytime. */
export async function settle(id: string, reason?: { resigned: string }) {
  const done = await db().transaction(async (tx) => {
    const [d] = await tx.select().from(duels).where(eq(duels.id, id)).for('update');
    if (d?.status !== 'live' || !d.startedAt || !d.endsAt) return false;
    const players = await tx
      .select()
      .from(duelPlayers)
      .where(eq(duelPlayers.duelId, id))
      .orderBy(asc(duelPlayers.learnerId));
    const now = Date.now();
    const over = now >= d.endsAt.getTime();
    const sides = [
      ...players.map((p) => ({ who: p.learnerId, rating: p.ratingBefore })),
      ...(d.bot ? [{ who: 'bot', rating: d.bot.rating }] : []),
    ];
    let winner: string | null | undefined;

    if (reason) {
      winner = sides.find((s) => s.who !== reason.resigned)?.who ?? null;
    } else if (d.mode === 'pattern') {
      if (!over) return false;
      const result = sides.map((s) => {
        if (s.who === 'bot') {
          const b = botScore(d.bot?.answers ?? [], PATTERN_MS);
          return { who: s.who, score: b.score, at: b.at ?? Infinity };
        }
        const p = players.find((x) => x.learnerId === s.who);
        return { who: s.who, score: p?.score ?? 0, at: rel(d, p?.scoredAt) ?? Infinity };
      });
      result.sort((a, b) => b.score - a.score || a.at - b.at);
      const [first, second] = result;
      winner =
        !first || !second || (first.score === second.score && first.at === second.at)
          ? null
          : first.who;
    } else {
      const accepted = await tx
        .select({
          who: submissions.learnerId,
          at: sql<Date>`min(${submissions.createdAt})`.mapWith((v) => new Date(v)),
        })
        .from(submissions)
        .where(
          and(
            eq(submissions.duelId, id),
            eq(submissions.kind, 'submit'),
            sql`${submissions.verdict}->>'status' = 'accepted'`,
          ),
        )
        .groupBy(submissions.learnerId);
      const times = accepted.map((a) => ({ who: a.who, at: a.at.getTime() }));
      if (d.bot?.solvesAt != null)
        times.push({ who: 'bot', at: d.startedAt.getTime() + d.bot.solvesAt });
      const happened = times.filter((t) => t.at <= now).sort((a, b) => a.at - b.at);
      if (happened[0]) winner = happened[0].who;
      else if (over) winner = null;
      else return false;
    }

    await tx.update(duels).set({ status: 'done', winner }).where(eq(duels.id, id));
    for (const p of players) {
      const other = sides.find((s) => s.who !== p.learnerId);
      if (!other) continue;
      const score = winner === null ? 0.5 : winner === p.learnerId ? 1 : 0;
      const current = await ratingOf(p.learnerId, d.mode, tx);
      const next = rate(current.rating, other.rating, score, current.games);
      await tx
        .insert(ratings)
        .values({
          learnerId: p.learnerId,
          mode: d.mode,
          rating: next,
          best: Math.max(START_RATING, next),
          games: 1,
          wins: score === 1 ? 1 : 0,
        })
        .onConflictDoUpdate({
          target: [ratings.learnerId, ratings.mode],
          set: {
            rating: next,
            best: sql`greatest(${ratings.best}, ${next})`,
            games: sql`${ratings.games} + 1`,
            wins: sql`${ratings.wins} + ${score === 1 ? 1 : 0}`,
            updatedAt: new Date(),
          },
        });
      await tx
        .update(duelPlayers)
        .set({ ratingAfter: next })
        .where(and(eq(duelPlayers.duelId, id), eq(duelPlayers.learnerId, p.learnerId)));
    }
    return true;
  });
  if (done) await publish(`duel:${id}`, { type: 'done' });
  return done;
}

/** Settles duels everyone walked away from. Runs a little at a time, from normal requests. */
export async function sweep() {
  const stale = await db()
    .select({ id: duels.id })
    .from(duels)
    .where(and(eq(duels.status, 'live'), sql`${duels.endsAt} < now() - interval '5 seconds'`))
    .limit(10);
  for (const d of stale) await settle(d.id).catch(() => {});
  await db()
    .delete(duels)
    .where(and(eq(duels.status, 'waiting'), sql`${duels.createdAt} < now() - interval '1 day'`));
}

export interface DuelView {
  id: string;
  mode: GameMode;
  status: 'waiting' | 'live' | 'done';
  invite?: string;
  startsAt?: number;
  endsAt?: number;
  /** The server's clock, so the browser can correct its own. */
  now: number;
  me: Side;
  them?: Side;
  questions?: Question[];
  mine?: { question: number; right: boolean; answer: string }[];
  problemSlug?: string;
  /** What the bot will do, so the page can show it as it happens. Holds no answers. */
  bot?: { answers?: { at: number; right: boolean }[]; solvesAt?: number | null };
  result?: 'win' | 'loss' | 'draw';
  /** After a pattern duel: every question you answered, and why. */
  review?: Reviewed[];
}
export interface Reviewed {
  slug: string;
  title: string;
  statement: string;
  pick: string;
  right: boolean;
  answer: string;
  why: string;
  /** Whether the other person got it. Missing if they never reached it. */
  them?: boolean;
}
interface Side {
  id: string;
  name: string;
  image?: string | null;
  bot?: boolean;
  rating: number;
  ratingAfter?: number | null;
  score: number;
  /** Code duels: the most tests passed so far. */
  passed?: number;
  total?: number;
}

export async function duelView(id: string, viewer: string): Promise<DuelView | undefined> {
  await settle(id).catch(() => {});
  const [d] = await db().select().from(duels).where(eq(duels.id, id));
  if (!d) return;
  const players = await db()
    .select({
      learnerId: duelPlayers.learnerId,
      ratingBefore: duelPlayers.ratingBefore,
      ratingAfter: duelPlayers.ratingAfter,
      score: duelPlayers.score,
      name: learners.name,
      userName: user.name,
      image: user.image,
    })
    .from(duelPlayers)
    .innerJoin(learners, eq(learners.id, duelPlayers.learnerId))
    .leftJoin(user, eq(user.id, learners.userId))
    .where(eq(duelPlayers.duelId, id));
  const me = players.find((p) => p.learnerId === viewer);
  if (!me) return;
  const other = players.find((p) => p.learnerId !== viewer);
  const progress =
    d.mode === 'code'
      ? await db()
          .select({
            who: submissions.learnerId,
            passed: sql<number>`max((${submissions.verdict}->>'passed')::int)`.mapWith(Number),
            total: sql<number>`max((${submissions.verdict}->>'total')::int)`.mapWith(Number),
          })
          .from(submissions)
          .where(
            and(
              eq(submissions.duelId, id),
              eq(submissions.kind, 'submit'),
              eq(submissions.status, 'done'),
            ),
          )
          .groupBy(submissions.learnerId)
      : [];
  const side = (p: (typeof players)[number]): Side => ({
    id: p.learnerId,
    name: nameOf({ id: p.learnerId, name: p.name, userName: p.userName }),
    image: p.image,
    rating: p.ratingBefore,
    ratingAfter: p.ratingAfter,
    score: p.score,
    ...progress.find((x) => x.who === p.learnerId),
  });
  const started = d.startedAt && Date.now() >= d.startedAt.getTime() - COUNTDOWN_MS;
  const mine =
    d.mode === 'pattern'
      ? await db()
          .select()
          .from(answers)
          .where(and(eq(answers.gameId, id), eq(answers.learnerId, viewer)))
          .orderBy(asc(answers.question))
      : [];
  const rounds = d.mode === 'pattern' ? newRounds(DUEL_QUESTIONS, d.seed) : [];
  const theirs =
    d.mode === 'pattern' && d.status === 'done' && other
      ? await db()
          .select({ question: answers.question, right: answers.right })
          .from(answers)
          .where(and(eq(answers.gameId, id), eq(answers.learnerId, other.learnerId)))
      : [];
  return {
    id: d.id,
    mode: d.mode,
    status: d.status,
    invite: d.status === 'waiting' ? (d.invite ?? undefined) : undefined,
    startsAt: d.startedAt?.getTime(),
    endsAt: d.endsAt?.getTime(),
    now: Date.now(),
    me: side(me),
    them: other
      ? side(other)
      : d.bot
        ? { id: 'bot', name: d.bot.name, bot: true, rating: d.bot.rating, score: 0 }
        : undefined,
    questions: started ? rounds.map(ask) : undefined,
    mine: mine.map((a) => ({
      question: a.question,
      right: a.right,
      answer: rounds[a.question]?.answer ?? '',
    })),
    review:
      d.status === 'done' && d.mode === 'pattern'
        ? mine.flatMap((a) => {
            const r = rounds[a.question];
            return r
              ? {
                  slug: r.slug,
                  title: r.title,
                  statement: r.statement,
                  pick: a.pick,
                  right: a.right,
                  answer: r.answer,
                  why: r.why,
                  them: d.bot
                    ? d.bot.answers?.[a.question]?.right
                    : theirs.find((t) => t.question === a.question)?.right,
                }
              : [];
          })
        : undefined,
    problemSlug: started ? (d.problemSlug ?? undefined) : undefined,
    bot: d.bot ? { answers: d.bot.answers, solvesAt: d.bot.solvesAt } : undefined,
    result:
      d.status !== 'done'
        ? undefined
        : d.winner === null
          ? 'draw'
          : d.winner === viewer
            ? 'win'
            : 'loss',
  };
}

/** Marks one pattern answer in a duel. Questions are answered in order. */
export async function answerDuel(id: string, learnerId: string, question: number, pick: string) {
  const out = await db().transaction(async (tx) => {
    const [d] = await tx.select().from(duels).where(eq(duels.id, id));
    if (d?.mode !== 'pattern' || !d.startedAt || !d.endsAt)
      throw new HttpError(404, 'No such duel.');
    const now = Date.now();
    if (d.status !== 'live' || now > d.endsAt.getTime() + 1000)
      throw new HttpError(409, 'Time is up.');
    if (now < d.startedAt.getTime()) throw new HttpError(409, 'Wait for the countdown.');
    const [me] = await tx
      .select()
      .from(duelPlayers)
      .where(and(eq(duelPlayers.duelId, id), eq(duelPlayers.learnerId, learnerId)))
      .for('update');
    if (!me) throw new HttpError(404, 'No such duel.');
    return mark(
      tx,
      { game: id, seed: d.seed, count: DUEL_QUESTIONS, learnerId, question, pick, now },
      async (right) => {
        if (!right) return me.score;
        await tx
          .update(duelPlayers)
          .set({ score: me.score + 1, scoredAt: new Date(now) })
          .where(and(eq(duelPlayers.duelId, id), eq(duelPlayers.learnerId, learnerId)));
        return me.score + 1;
      },
    );
  });
  await publish(`duel:${id}`, { type: 'score', who: learnerId, score: out.score, question });
  return out;
}

async function mark(
  tx: Tx,
  g: {
    game: string;
    seed: number;
    count: number;
    learnerId: string;
    question: number;
    pick: string;
    now: number;
  },
  scored: (right: boolean) => Promise<number>,
) {
  const before = await tx
    .select()
    .from(answers)
    .where(and(eq(answers.gameId, g.game), eq(answers.learnerId, g.learnerId)))
    .orderBy(desc(answers.question));
  if (g.question !== before.length) throw new HttpError(409, 'Answer the questions in order.');
  const last = before[0];
  if (last && !last.right && g.now - last.at.getTime() < WRONG_PAUSE_MS - 200)
    throw new HttpError(429, 'Take a breath after a wrong answer.');
  const round = newRounds(g.count, g.seed)[g.question];
  if (!round) throw new HttpError(409, 'There are no more questions.');
  const right = round.answer === g.pick;
  await tx.insert(answers).values({
    gameId: g.game,
    learnerId: g.learnerId,
    question: g.question,
    pick: g.pick,
    right,
    at: new Date(g.now),
  });
  return {
    right,
    answer: round.answer,
    why: round.why,
    slug: round.slug,
    title: round.title,
    score: await scored(right),
  };
}

/** A code duel submission came back from the judge. */
export async function judgedInDuel(
  duelId: string,
  learnerId: string,
  verdict: Verdict,
  kind: 'run' | 'submit',
) {
  await publish(`duel:${duelId}`, {
    type: 'progress',
    who: learnerId,
    kind,
    status: verdict.status,
    passed: verdict.passed,
    total: verdict.total,
  });
  if (kind === 'submit' && verdict.status === 'accepted') await settle(duelId);
}

export async function resign(duelId: string, learnerId: string) {
  return settle(duelId, { resigned: learnerId });
}

// Sprints: a minute of naming patterns, alone.

export async function startSprint(learnerId: string, beats?: string) {
  const target = beats ? await sprintToBeat(beats) : undefined;
  if (beats && !target) throw new HttpError(404, 'That challenge does not exist.');
  const [s] = await db()
    .insert(sprints)
    .values({
      learnerId,
      seed: target?.seed ?? newSeed(),
      beats: target?.id,
      endsAt: new Date(Date.now() + SPRINT_MS),
    })
    .returning();
  if (!s) throw new Error('Could not start');
  return {
    id: s.id,
    endsAt: s.endsAt.getTime(),
    now: Date.now(),
    questions: newRounds(SPRINT_QUESTIONS, s.seed).map(ask),
  };
}

export async function answerSprint(id: string, learnerId: string, question: number, pick: string) {
  return db().transaction(async (tx) => {
    const [s] = await tx
      .select()
      .from(sprints)
      .where(and(eq(sprints.id, id), eq(sprints.learnerId, learnerId)))
      .for('update');
    if (!s) throw new HttpError(404, 'No such sprint.');
    const now = Date.now();
    if (s.done || now > s.endsAt.getTime() + 1500) {
      if (!s.done) await tx.update(sprints).set({ done: true }).where(eq(sprints.id, id));
      throw new HttpError(409, 'Time is up.');
    }
    const out = await mark(
      tx,
      { game: id, seed: s.seed, count: SPRINT_QUESTIONS, learnerId, question, pick, now },
      async (right) => (right ? s.score + 1 : s.score),
    );
    const misses = s.misses + (out.right ? 0 : 1);
    const done = misses >= SPRINT_MISSES;
    await tx.update(sprints).set({ score: out.score, misses, done }).where(eq(sprints.id, id));
    return { ...out, misses, done };
  });
}

/** A finished sprint someone shared. Anyone with the link may see the name and score. */
export async function sprintToBeat(id: string) {
  const [s] = await db()
    .select({
      id: sprints.id,
      seed: sprints.seed,
      score: sprints.score,
      learnerId: sprints.learnerId,
      name: learners.name,
      userName: user.name,
    })
    .from(sprints)
    .innerJoin(learners, eq(learners.id, sprints.learnerId))
    .leftJoin(user, eq(user.id, learners.userId))
    .where(and(eq(sprints.id, id), sql`(${sprints.done} or ${sprints.endsAt} < now())`));
  return (
    s && {
      id: s.id,
      seed: s.seed,
      score: s.score,
      by: s.learnerId,
      name: nameOf({ id: s.learnerId, name: s.name, userName: s.userName }),
    }
  );
}

// The daily problem.

export async function startDaily(learnerId: string) {
  const day = utcDay();
  const p = dailyProblem(day);
  await db()
    .insert(dailyRuns)
    .values({ learnerId, day, problemSlug: p.slug })
    .onConflictDoNothing();
  return p.slug;
}

/** Called for every accepted submission. Stops the daily clock if this was today's problem. */
export async function solvedDaily(learnerId: string, slug: string) {
  const day = utcDay();
  if (dailyProblem(day).slug !== slug) return;
  await db()
    .update(dailyRuns)
    .set({
      solvedAt: new Date(),
      ms: sql`(extract(epoch from now() - ${dailyRuns.startedAt}) * 1000)::int`,
    })
    .where(
      and(eq(dailyRuns.learnerId, learnerId), eq(dailyRuns.day, day), isNull(dailyRuns.solvedAt)),
    );
}

export async function liveDuelsOf(learnerId: string) {
  return db()
    .select({ id: duels.id, mode: duels.mode, status: duels.status })
    .from(duelPlayers)
    .innerJoin(duels, eq(duels.id, duelPlayers.duelId))
    .where(and(eq(duelPlayers.learnerId, learnerId), inArray(duels.status, ['live', 'waiting'])))
    .orderBy(desc(duels.createdAt))
    .limit(3);
}
