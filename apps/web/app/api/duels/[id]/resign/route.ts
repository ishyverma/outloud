import { z } from 'zod';
import { resign } from '@/lib/server/games';
import { assertSameOrigin, HttpError, route } from '@/lib/server/http';
import { currentLearner } from '@/lib/server/learner';

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const id = z.uuid().safeParse((await ctx.params).id);
  const me = await currentLearner();
  if (!id.success || !me) throw new HttpError(404, 'No such duel.');
  await resign(id.data, me);
  return new Response(null, { status: 204 });
});
