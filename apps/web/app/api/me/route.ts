import { eq, hintsOpened, interviews, messages, reviews, submissions } from '@outloud/db';
import { db } from '@/lib/server/db';
import { assertSameOrigin, HttpError, route } from '@/lib/server/http';
import { currentLearner, forgetLearner } from '@/lib/server/learner';

/** Everything we hold about this learner. */
export const GET = route(async () => {
  const id = await currentLearner();
  if (!id) throw new HttpError(404, 'Nothing is stored for you yet.');
  const [s, m, i, r, h] = await Promise.all([
    db().select().from(submissions).where(eq(submissions.learnerId, id)),
    db().select().from(messages).where(eq(messages.learnerId, id)),
    db().select().from(interviews).where(eq(interviews.learnerId, id)),
    db().select().from(reviews).where(eq(reviews.learnerId, id)),
    db().select().from(hintsOpened).where(eq(hintsOpened.learnerId, id)),
  ]);
  return Response.json(
    { submissions: s, messages: m, interviews: i, reviews: r, hintsOpened: h },
    { headers: { 'content-disposition': 'attachment; filename="outloud-data.json"' } },
  );
});

export const DELETE = route(async (req: Request) => {
  assertSameOrigin(req);
  const id = await currentLearner();
  if (id) await forgetLearner(id);
  return new Response(null, { status: 204 });
});
