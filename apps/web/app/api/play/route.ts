import { z } from 'zod';
import { findMatch, leaveQueue, waitingFor } from '@/lib/server/games';
import { HttpError, readBody, route } from '@/lib/server/http';
import { currentLearner, ensureLearner } from '@/lib/server/learner';

const Mode = z.enum(['pattern', 'code']);

/** Find an opponent. Returns a duel, or says you are waiting. */
export const POST = route(async (req: Request) => {
  const { mode } = await readBody(req, z.object({ mode: Mode }));
  return Response.json(await findMatch(await ensureLearner(), mode));
});

/** For a page that missed the live message: still waiting, or matched? */
export const GET = route(async (req: Request) => {
  const mode = Mode.safeParse(new URL(req.url).searchParams.get('mode'));
  const me = await currentLearner();
  if (!mode.success || !me) throw new HttpError(400, 'Say which game.');
  return Response.json(await waitingFor(me, mode.data));
});

export const DELETE = route(async () => {
  const me = await currentLearner();
  if (me) await leaveQueue(me);
  return new Response(null, { status: 204 });
});
