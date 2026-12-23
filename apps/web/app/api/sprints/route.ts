import { z } from 'zod';
import { startSprint } from '@/lib/server/games';
import { readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

export const POST = route(async (req: Request) => {
  const { beats } = await readBody(req, z.object({ beats: z.uuid().optional() }));
  return Response.json(await startSprint(await ensureLearner(), beats), { status: 201 });
});
