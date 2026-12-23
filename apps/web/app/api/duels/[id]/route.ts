import { z } from 'zod';
import { duelView } from '@/lib/server/games';
import { HttpError, route } from '@/lib/server/http';
import { currentLearner } from '@/lib/server/learner';

export const dynamic = 'force-dynamic';

export const GET = route(async (_: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = z.uuid().safeParse((await ctx.params).id);
  const me = await currentLearner();
  const view = id.success && me ? await duelView(id.data, me) : undefined;
  if (!view) throw new HttpError(404, 'No such duel.');
  return Response.json(view, { headers: { 'cache-control': 'no-store' } });
});
