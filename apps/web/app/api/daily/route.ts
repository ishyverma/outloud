import { startDaily } from '@/lib/server/games';
import { assertSameOrigin, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

/** Starts today's clock. Opening it again keeps the first start. */
export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  return Response.json({ slug: await startDaily(await ensureLearner()) });
});
