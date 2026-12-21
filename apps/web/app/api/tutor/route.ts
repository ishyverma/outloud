import { and, asc, desc, eq, interviews, isNull, messages, submissions } from '@outloud/db';
import { COMPANIES, getProblem, LANGUAGES } from '@outloud/problems';
import { z } from 'zod';
import { ask, type Turn } from '@/lib/server/ai';
import { db } from '@/lib/server/db';
import { HttpError, readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';
import { interviewerPrompt, learnerMessage, TUTOR_MODES, tutorPrompt } from '@/lib/server/prompts';

const Body = z.object({
  problemSlug: z.string().max(80),
  mode: z.enum(TUTOR_MODES).default('chat'),
  /** Empty only when an interview opens. */
  text: z.string().max(4000),
  code: z.string().max(50_000),
  language: z.enum(LANGUAGES),
  spoken: z.boolean().default(false),
  interviewId: z.uuid().optional(),
});

export const POST = route(async (req: Request) => {
  const body = await readBody(req, Body);
  const p = getProblem(body.problemSlug);
  if (!p) throw new HttpError(404, 'There is no such problem.');
  const learnerId = await ensureLearner();

  const thread = and(
    eq(messages.learnerId, learnerId),
    body.interviewId
      ? eq(messages.interviewId, body.interviewId)
      : and(eq(messages.problemSlug, p.slug), isNull(messages.interviewId)),
  );
  // History comes from our own records, so a page can't put words in the tutor's mouth.
  const past = (
    await db().select().from(messages).where(thread).orderBy(desc(messages.createdAt)).limit(30)
  ).reverse();
  const tries = await db()
    .select({ verdict: submissions.verdict, kind: submissions.kind })
    .from(submissions)
    .where(and(eq(submissions.learnerId, learnerId), eq(submissions.problemSlug, p.slug)))
    .orderBy(desc(submissions.createdAt))
    .limit(20);

  let system: string;
  if (body.interviewId) {
    const [i] = await db()
      .select()
      .from(interviews)
      .where(and(eq(interviews.id, body.interviewId), eq(interviews.learnerId, learnerId)))
      .orderBy(asc(interviews.startedAt));
    if (!i?.problemSlugs.includes(p.slug)) throw new HttpError(404, 'There is no such interview.');
    if (i.endedAt) throw new HttpError(409, 'This interview has ended.');
    const track = COMPANIES[i.company];
    const minute = Math.floor((Date.now() - i.startedAt.getTime()) / 60_000);
    const place = i.problemSlugs.indexOf(p.slug) + 1;
    system = interviewerPrompt(
      track,
      p,
      `It is minute ${minute} of ${track.minutes}. This is problem ${place} of ${i.problemSlugs.length}. Close to the end, start wrapping up.`,
      body.spoken,
    );
  } else {
    if (!body.text.trim()) throw new HttpError(400, 'Say something first.');
    const submitted = tries.filter((t) => t.kind === 'submit');
    const outcomes = submitted.map((t) => t.verdict?.status ?? 'waiting').slice(0, 6);
    system = tutorPrompt(
      p,
      body.mode,
      body.spoken,
      outcomes.length
        ? `Their submissions here so far, newest first: ${outcomes.join(', ')}.`
        : 'They have not submitted anything for this problem yet.',
    );
  }

  const said = body.text.trim() || '(The candidate has just joined. Greet them briefly and begin.)';
  const turns: Turn[] = [
    ...past.map(
      (m): Turn => ({ role: m.role === 'tutor' ? 'assistant' : 'user', content: m.text }),
    ),
    { role: 'user', content: learnerMessage(said, body.code, body.language, tries[0]?.verdict) },
  ];
  const parts = ask(req, { system, turns });
  // Waiting for the first words turns "not signed in" into a real error status.
  const first = await parts.next();
  const row = { learnerId, interviewId: body.interviewId, problemSlug: p.slug };
  if (body.text.trim()) {
    await db()
      .insert(messages)
      .values({ ...row, role: 'learner', text: body.text.trim() });
  }

  let reply = '';
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (let part = first; !part.done; part = await parts.next()) {
          reply += part.value;
          controller.enqueue(encoder.encode(part.value));
        }
        if (reply)
          await db()
            .insert(messages)
            .values({ ...row, role: 'tutor', text: reply });
        controller.close();
      } catch (e) {
        if (reply)
          await db()
            .insert(messages)
            .values({ ...row, role: 'tutor', text: reply });
        controller.error(e);
      }
    },
    async cancel() {
      await parts.return(undefined);
    },
  });
  return new Response(stream, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
});
