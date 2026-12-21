import 'server-only';
import { eq, learners } from '@outloud/db';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { db } from './db';

const COOKIE = 'outloud_guest';

/** The guest's id is random and only ever stored in an HttpOnly cookie. */
export async function currentLearner(): Promise<string | undefined> {
  const id = z.uuid().safeParse((await cookies()).get(COOKIE)?.value);
  return id.success ? id.data : undefined;
}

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

export async function forgetLearner(id: string) {
  await db().delete(learners).where(eq(learners.id, id));
  (await cookies()).delete(COOKIE);
}
