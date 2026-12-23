import { z } from 'zod';
import { answerDuel } from '@/lib/server/games';
import { HttpError, readBody, route } from '@/lib/server/http';
import { currentLearner } from '@/lib/server/learner';

const Body = z.object({ question: z.number().int().min(0).max(100), pick: z.string().max(40) });

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = z.uuid().safeParse((await ctx.params).id);
  const { question, pick } = await readBody(req, Body);
  const me = await currentLearner();
  if (!id.success || !me) throw new HttpError(404, 'No such duel.');
  return Response.json(await answerDuel(id.data, me, question, pick));
});
