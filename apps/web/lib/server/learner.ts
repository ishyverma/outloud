import 'server-only';
import { and, eq, learners, sql, user } from '@outloud/db';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { z } from 'zod';
import { guestName, publicName } from '../game';
import { signedIn } from './auth';
import { db } from './db';

const COOKIE = 'outloud_guest';

async function guestId(): Promise<string | undefined> {
  const id = z.uuid().safeParse((await cookies()).get(COOKIE)?.value);
  return id.success ? id.data : undefined;
}

/** Tables that belong to a learner, and whether two rows could clash when merging. */
const OWNED: [table: string, key?: string][] = [
  ['submissions'],
  ['messages'],
  ['interviews'],
  ['duel_players'],
  ['answers', 'game_id, question'],
  ['sprints'],
  ['plays'],
  ['hints_opened', 'problem_slug, level'],
  ['reviews', 'problem_slug'],
  ['daily_runs', 'day'],
];

/** A guest who signs in keeps everything they did before. */
async function absorb(guest: string, into: string) {
  await db().transaction(async (tx) => {
    for (const [table, key] of OWNED) {
      const clash = key
        ? sql` and not exists (select 1 from ${sql.identifier(table)} o where o.learner_id = ${into} and ${sql.raw(
            key
              .split(', ')
              .map((k) => `o.${k} = t.${k}`)
              .join(' and '),
          )})`
        : sql``;
      await tx.execute(
        sql`update ${sql.identifier(table)} t set learner_id = ${into} where t.learner_id = ${guest}${clash}`,
      );
    }
    // A rating earned as a guest counts if it is better than the account's.
    await tx.execute(sql`
      insert into ratings (learner_id, mode, rating, best, games, wins)
      select ${into}, mode, rating, best, games, wins from ratings where learner_id = ${guest}
      on conflict (learner_id, mode) do update set
        rating = greatest(ratings.rating, excluded.rating),
        best = greatest(ratings.best, excluded.best),
        games = ratings.games + excluded.games,
        wins = ratings.wins + excluded.wins`);
    await tx.delete(learners).where(eq(learners.id, guest));
  });
}

/** The account's learner, made from the guest's on first sign-in. */
async function learnerFor(account: { id: string }, guest?: string): Promise<string> {
  const [mine] = await db()
    .select({ id: learners.id })
    .from(learners)
    .where(eq(learners.userId, account.id));
  const [unclaimed] = guest
    ? await db()
        .select({ id: learners.id })
        .from(learners)
        .where(and(eq(learners.id, guest), sql`${learners.userId} is null`))
    : [];
  if (mine) {
    if (unclaimed && unclaimed.id !== mine.id) await absorb(unclaimed.id, mine.id);
    return mine.id;
  }
  if (unclaimed) {
    await db().update(learners).set({ userId: account.id }).where(eq(learners.id, unclaimed.id));
    return unclaimed.id;
  }
  const [made] = await db()
    .insert(learners)
    .values({ userId: account.id })
    .onConflictDoNothing()
    .returning({ id: learners.id });
  if (made) return made.id;
  const [raced] = await db()
    .select({ id: learners.id })
    .from(learners)
    .where(eq(learners.userId, account.id));
  if (!raced) throw new Error('Could not find the learner');
  return raced.id;
}

/** Who is looking: their account if they signed in, otherwise the guest in this browser. */
export const currentLearner = cache(async (): Promise<string | undefined> => {
  const account = await signedIn();
  if (account) return learnerFor(account, await guestId());
  return guestId();
});

/** For route handlers. Creates a guest on the first action worth saving. */
export async function ensureLearner(): Promise<string> {
  const id = await currentLearner();
  if (id) {
    const [found] = await db()
      .select({ id: learners.id })
      .from(learners)
      .where(eq(learners.id, id));
    if (found) return id;
  }
  const [made] = await db().insert(learners).values({}).returning({ id: learners.id });
  if (!made) throw new Error('Could not create a learner');
  (await cookies()).set(COOKIE, made.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });
  return made.id;
}

/** The name shown for a learner on boards and in duels. */
export function nameOf(row: { id: string; name: string | null; userName: string | null }) {
  return row.name ?? (row.userName ? publicName(row.userName) : guestName(row.id));
}

export async function whoIs(id: string) {
  const [row] = await db()
    .select({
      id: learners.id,
      name: learners.name,
      userName: user.name,
      image: user.image,
      signedIn: sql<boolean>`${learners.userId} is not null`,
    })
    .from(learners)
    .leftJoin(user, eq(user.id, learners.userId))
    .where(eq(learners.id, id));
  return row && { id: row.id, name: nameOf(row), image: row.image, signedIn: row.signedIn };
}

export async function forgetLearner(id: string) {
  const [row] = await db()
    .select({ userId: learners.userId })
    .from(learners)
    .where(eq(learners.id, id));
  await db().delete(learners).where(eq(learners.id, id));
  // Their account goes too, with its sessions.
  if (row?.userId) await db().delete(user).where(eq(user.id, row.userId));
  (await cookies()).delete(COOKIE);
}
