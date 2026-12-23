import {
  answers,
  dailyRuns,
  duelPlayers,
  eq,
  hintsOpened,
  interviews,
  learners,
  messages,
  plays,
  ratings,
  reviews,
  sprints,
  submissions,
} from '@outloud/db';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { assertSameOrigin, HttpError, readBody, route } from '@/lib/server/http';
import { currentLearner, ensureLearner, forgetLearner } from '@/lib/server/learner';

/** Everything we hold about this learner. */
export const GET = route(async () => {
  const id = await currentLearner();
  if (!id) throw new HttpError(404, 'Nothing is stored for you yet.');
  const [s, m, i, r, h, ratingRows, duelRows, sprintRows, answerRows, dailyRows, playRows] =
    await Promise.all([
      db().select().from(submissions).where(eq(submissions.learnerId, id)),
      db().select().from(messages).where(eq(messages.learnerId, id)),
      db().select().from(interviews).where(eq(interviews.learnerId, id)),
      db().select().from(reviews).where(eq(reviews.learnerId, id)),
      db().select().from(hintsOpened).where(eq(hintsOpened.learnerId, id)),
      db().select().from(ratings).where(eq(ratings.learnerId, id)),
      db().select().from(duelPlayers).where(eq(duelPlayers.learnerId, id)),
      db().select().from(sprints).where(eq(sprints.learnerId, id)),
      db().select().from(answers).where(eq(answers.learnerId, id)),
      db().select().from(dailyRuns).where(eq(dailyRuns.learnerId, id)),
      db().select().from(plays).where(eq(plays.learnerId, id)),
    ]);
  return Response.json(
    {
      submissions: s,
      messages: m,
      interviews: i,
      reviews: r,
      hintsOpened: h,
      ratings: ratingRows,
      duels: duelRows,
      sprints: sprintRows,
      answers: answerRows,
      dailyProblems: dailyRows,
      littleGames: playRows,
    },
    { headers: { 'content-disposition': 'attachment; filename="outloud-data.json"' } },
  );
});

export const DELETE = route(async (req: Request) => {
  assertSameOrigin(req);
  const id = await currentLearner();
  if (id) await forgetLearner(id);
  return new Response(null, { status: 204 });
});

/** The name shown on leaderboards. Letters, numbers, spaces, dots and dashes. */
const Name = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(24)
    .regex(/^[\p{L}\p{N} .'-]+$/u),
});
export const PATCH = route(async (req: Request) => {
  const { name } = await readBody(req, Name);
  await db()
    .update(learners)
    .set({ name })
    .where(eq(learners.id, await ensureLearner()));
  return new Response(null, { status: 204 });
});
