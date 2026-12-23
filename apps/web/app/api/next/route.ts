import { route } from '@/lib/server/http';
import { learningState, nextProblem } from '@/lib/server/learning';

/** What a solve just earned, and where to go from here. */
export const GET = route(async (req: Request) => {
  const state = await learningState();
  const after = new URL(req.url).searchParams.get('after') ?? undefined;
  const { problem } = nextProblem(state, after);
  return Response.json({
    points: state.wins.points,
    streak: state.wins.streak,
    next: { slug: problem.slug, title: problem.title },
  });
});
