import { and, duelPlayers, eq } from '@outloud/db';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { HttpError, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';
import { stream } from '@/lib/server/live';

export const dynamic = 'force-dynamic';

/** Live events: your own (matchmaking) and, if you play in it, one duel's. */
export const GET = route(async (req: Request) => {
  // A first-time visitor gets their guest here, so the stream starts with the right identity.
  const me = await ensureLearner();
  const duel = z
    .uuid()
    .optional()
    .safeParse(new URL(req.url).searchParams.get('duel') ?? undefined);
  if (!duel.success) throw new HttpError(400, 'Bad duel.');
  const topics = [`learner:${me}`];
  if (duel.data) {
    const [seat] = await db()
      .select()
      .from(duelPlayers)
      .where(and(eq(duelPlayers.duelId, duel.data), eq(duelPlayers.learnerId, me)));
    if (!seat) throw new HttpError(404, 'No such duel.');
    topics.push(`duel:${duel.data}`);
  }
  return stream(topics, req.signal);
});
