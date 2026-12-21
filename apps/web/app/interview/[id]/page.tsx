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
    <main className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">Your {track.name} report</h1>
      {r ? (
        <>
          <p className="mt-5 max-w-[62ch] text-xl">{r.summary}</p>
          <p className="mt-4 text-soft">
            {r.facts.minutes} {r.facts.minutes === 1 ? 'minute' : 'minutes'}. The judge accepted{' '}
            {r.facts.solved} of {r.facts.problems}.
          </p>
          <div className="mt-10 rounded-xl bg-paper">
            {r.areas.map((a) => (
              <section
                key={a.name}
                className="grid gap-x-8 gap-y-2 border-b border-wall p-5 last:border-0 sm:grid-cols-[13rem_1fr]"
              >
                <div>
                  <h2 className="text-lg">{a.name}</h2>
                  <p className={a.score && a.score >= 3 ? 'text-pass' : 'text-soft'}>
                    {a.score ? `${LEVEL[a.score]}, ${a.score} of 4` : 'Not scored'}
                  </p>
                </div>
                <div className="grid gap-3">
                  <p>{a.comment}</p>
                  {a.evidence.map((q) => (
                    <blockquote key={q} className="rounded-lg bg-wall px-3 py-2 text-[15px]">
                      “{q}”
                    </blockquote>
                  ))}
                  {a.score === null && (
                    <p className="text-[15px] text-soft">
                      The AI gave a score but none of its quotes matched what you said, so we
                      removed it.
                    </p>
                  )}
                </div>
              </section>
            ))}
          </div>
          <h2 className="mt-10 text-2xl">Practise next</h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5">
            {r.nextSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      ) : (
        <FinishAgain id={i.id} />
      )}
      <h2 className="mt-10 text-2xl">The problems</h2>
      <ul className="mt-3 grid gap-2">
        {problems.map((p) => (
          <li key={p.slug}>
            <Link className="underline underline-offset-4" href={`/problems/${p.slug}`}>
              {p.title}
            </Link>{' '}
            <span className="text-soft">to try again with the tutor</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
