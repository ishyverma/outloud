import { and, asc, eq, interviews, messages } from '@outloud/db';
import { COMPANIES, getProblem, toPublic } from '@outloud/problems';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { FinishAgain } from '@/components/finish-again';
import { Workspace } from '@/components/workspace';
import { db } from '@/lib/server/db';
import { currentLearner } from '@/lib/server/learner';

export const metadata: Metadata = { title: 'Interview' };

const LEVEL = ['', 'Well below the bar', 'Below the bar', 'Meets the bar', 'Above the bar'];

export default async function InterviewRoom({ params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const learnerId = await currentLearner();
  if (!id.success || !learnerId) notFound();
  const [i] = await db()
    .select()
    .from(interviews)
    .where(and(eq(interviews.id, id.data), eq(interviews.learnerId, learnerId)));
  if (!i) notFound();
  const track = COMPANIES[i.company];
  const problems = i.problemSlugs.flatMap((s) => getProblem(s) ?? []);

  if (!i.endedAt) {
    const past = await db()
      .select({ id: messages.id, role: messages.role, text: messages.text })
      .from(messages)
      .where(eq(messages.interviewId, i.id))
      .orderBy(asc(messages.createdAt));
    return (
      <Workspace
        problems={problems.map(toPublic)}
        past={past}
        interview={{
          id: i.id,
          name: track.name,
          canRun: track.canRun,
          endsAt: i.startedAt.getTime() + track.minutes * 60_000,
        }}
      />
    );
  }

  const r = i.report;
  return (
    <main className="mx-auto max-w-3xl px-4 pt-14 pb-24 sm:px-6">
      <h1 className="text-[clamp(2.6rem,7vw,5rem)] leading-[0.88] font-extrabold tracking-[-0.03em]">
        Your {track.name} report
      </h1>
      {r ? (
        <>
          <p className="mt-3 max-w-[62ch]">{r.summary}</p>
          <p className="mt-2 text-soft">
            {r.facts.minutes} {r.facts.minutes === 1 ? 'minute' : 'minutes'}. The judge accepted{' '}
            {r.facts.solved} of {r.facts.problems}.
          </p>
          <div className="mt-10">
            {r.areas.map((a) => (
              <section
                key={a.name}
                className="grid gap-x-8 gap-y-3 border-t border-line py-5 sm:grid-cols-[12rem_1fr]"
              >
                <div>
                  <h2>{a.name}</h2>
                  <div className="mt-2 flex max-w-40 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 flex-1 rounded-full ${a.score && n <= a.score ? 'bg-pip' : 'bg-raised'}`}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-[13px] text-soft">
                    {a.score ? `${LEVEL[a.score]}, ${a.score} of 4` : 'Not scored'}
                  </p>
                </div>
                <div className="grid content-start gap-2">
                  <p>{a.comment}</p>
                  {a.evidence.map((q) => (
                    <blockquote key={q} className="text-soft">
                      “{q}”
                    </blockquote>
                  ))}
                  {a.score === null && (
                    <p className="text-soft">
                      The AI gave a score but none of its quotes matched what you said, so we
                      removed it.
                    </p>
                  )}
                </div>
              </section>
            ))}
          </div>
          <section className="border-t border-line pt-5">
            <h2>Practise next</h2>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5">
              {r.nextSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <FinishAgain id={i.id} />
      )}
      <h2 className="mt-12">Try it again with the tutor</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {problems.map((p) => (
          <li key={p.slug}>
            <Link className="btn btn-quiet" href={`/problems/${p.slug}`}>
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
