import { and, asc, eq, inArray, interviews, isNull, messages, submissions } from '@outloud/db';
import { COMPANIES, getProblem, LANGUAGES } from '@outloud/problems';
import { z } from 'zod';
import { askForText } from '@/lib/server/ai';
import { db } from '@/lib/server/db';
import { HttpError, readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';
import { reportPrompt } from '@/lib/server/prompts';
import { checkReport } from '@/lib/server/report';
import { enqueue } from '@/lib/server/submissions';

const Body = z.object({
  answers: z
    .array(
      z.object({
        problemSlug: z.string().max(80),
        language: z.enum(LANGUAGES),
        source: z.string().max(50_000),
      }),
    )
    .max(3),
});

async function waitForVerdicts(ids: string[]) {
  const until = Date.now() + 60_000;
  for (;;) {
    const rows = ids.length
      ? await db().select().from(submissions).where(inArray(submissions.id, ids))
      : [];
    if (rows.every((r) => r.status === 'done') || Date.now() > until) return rows;
    await new Promise((r) => setTimeout(r, 400));
  }
}

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { answers } = await readBody(req, Body);
  const id = z.uuid().safeParse((await ctx.params).id);
  const learnerId = await ensureLearner();
  const mine = and(eq(interviews.id, id.data ?? ''), eq(interviews.learnerId, learnerId));
  const [i] = id.success ? await db().select().from(interviews).where(mine) : [];
  if (!i) throw new HttpError(404, 'There is no such interview.');
  if (i.report) return Response.json({ ok: true });
  // Kept if the report fails, so asking again doesn't stretch the interview's length.
  const endedAt = i.endedAt ?? new Date();
  await db()
    .update(interviews)
    .set({ endedAt })
    .where(and(mine, isNull(interviews.endedAt)));

  // The judge settles correctness before any model gives an opinion.
  const final = answers.filter((a) => i.problemSlugs.includes(a.problemSlug) && a.source.trim());
  const ids: string[] = [];
  for (const a of final) {
    ids.push(await enqueue({ ...a, learnerId, kind: 'submit', interviewId: i.id }));
  }
  const verdicts = await waitForVerdicts(ids);
  const talk = await db()
    .select()
    .from(messages)
    .where(and(eq(messages.interviewId, i.id), eq(messages.learnerId, learnerId)))
    .orderBy(asc(messages.createdAt));
  const said = talk.filter((m) => m.role === 'learner').map((m) => m.text);

  const facts = {
    minutes: Math.max(1, Math.round((endedAt.getTime() - i.startedAt.getTime()) / 60_000)),
    problems: i.problemSlugs.length,
    solved: new Set(
      verdicts.filter((v) => v.verdict?.status === 'accepted').map((v) => v.problemSlug),
    ).size,
    submissions: verdicts.length,
  };
  const material = `Style: ${COMPANIES[i.company].name}. ${facts.minutes} minutes used of ${COMPANIES[i.company].minutes}.

<transcript>
${talk.map((m) => `${m.role === 'tutor' ? 'INTERVIEWER' : 'CANDIDATE'}: ${m.text}`).join('\n')}
</transcript>

${final
  .map((a) => {
    const v = verdicts.find((x) => x.problemSlug === a.problemSlug)?.verdict;
    return `<final_code problem="${getProblem(a.problemSlug)?.title}" judge="${v ? `${v.status}, ${v.passed} of ${v.total} tests passed` : 'no result'}">\n${a.source}\n</final_code>`;
  })
  .join('\n')}`;

  const text = await askForText(req, {
    system: reportPrompt,
    turns: [{ role: 'user', content: material }],
  });
  let report: ReturnType<typeof checkReport>;
  try {
    report = checkReport(text, [...said, ...final.map((a) => a.source)].join('\n'), facts);
  } catch {
    throw new HttpError(502, 'The report came back garbled. Your interview is saved. Try again.');
  }
  await db().update(interviews).set({ report }).where(mine);
  return Response.json({ ok: true });
});
