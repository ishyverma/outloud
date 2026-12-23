import { z } from 'zod';
import { type GameId, isGame } from '@/lib/arcade/rounds';
import { finishGame } from '@/lib/server/arcade';
import { readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

const Body = z.object({
  game: z.custom<GameId>((g) => typeof g === 'string' && isGame(g)),
  right: z.number().int().min(0).max(20),
  combo: z.number().int().min(0).max(20),
  ms: z.number().int().min(0).max(3_600_000),
});

/** Someone finished a little game. Unranked, so the browser's own marking is good enough. */
export const POST = route(async (req: Request) => {
  const { game, ...result } = await readBody(req, Body);
  return Response.json(await finishGame(await ensureLearner(), game, result), { status: 201 });
});
