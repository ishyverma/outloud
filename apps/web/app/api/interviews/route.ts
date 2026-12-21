import { and, eq, interviews, submissions } from '@outloud/db';
import { COMPANIES, type CompanySlug, PROBLEMS } from '@outloud/problems';
import { z } from 'zod';
import { db } from '@/lib/server/db';
import { readBody, route } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

const Body = z.object({
  company: z.enum(Object.keys(COMPANIES) as [CompanySlug, ...CompanySlug[]]),
});

export const POST = route(async (req: Request) => {
  const { company } = await readBody(req, Body);
  const learnerId = await ensureLearner();
  const seen = new Set(
    (
      await db()
        .selectDistinct({ slug: submissions.problemSlug })
        .from(submissions)
        .where(and(eq(submissions.learnerId, learnerId), eq(submissions.kind, 'submit')))
    ).map((r) => r.slug),
  );
  // Prefer problems the learner has not tried, and never two from one pattern.
  const pool = PROBLEMS.filter((p) => p.companies.includes(company) && p.difficulty !== 'Easy')
    .map((p) => ({ p, rank: Math.random() + (seen.has(p.slug) ? 1 : 0) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ p }) => p);
  const picked: typeof pool = [];
  for (const p of pool) {
    if (
      picked.length < COMPANIES[company].problems &&
      !picked.some((q) => q.pattern === p.pattern)
    ) {
      picked.push(p);
    }
  }
  const [row] = await db()
    .insert(interviews)
    .values({ learnerId, company, problemSlugs: picked.map((p) => p.slug) })
    .returning({ id: interviews.id });
  return Response.json({ id: row?.id }, { status: 201 });
});
