import { COMPANIES } from '@outloud/problems';
import type { Metadata } from 'next';
import { Pip } from '@/components/pip';
import { StartInterview } from '@/components/start-interview';
import { pipCanTalk } from '@/lib/server/ai';

export const metadata: Metadata = { title: 'Mock interviews' };

export default function InterviewPage() {
  return (
    <main className="pb-24">
      <section className="poster mx-3 h-[25rem] rounded-[2.25rem] text-white sm:mx-5">
        <Pip
          glasses
          className="absolute! -right-8 -bottom-24 size-[18rem] sm:right-[4vw] sm:-bottom-28 sm:size-[33rem]"
        />
        <div className="absolute top-7 left-6 sm:top-auto sm:bottom-10 sm:left-10">
          <h1 className="text-[clamp(3.4rem,9.5vw,8.5rem)] leading-[0.8] font-extrabold tracking-[-0.03em]">
            <span className="rise block">Mock</span>
            <span className="rise block [--i:1]">interviews</span>
          </h1>
        </div>
        <p className="rise absolute top-[8.75rem] right-6 left-6 max-w-[30ch] text-lg leading-snug font-medium [--i:2] sm:top-10 sm:right-auto sm:left-11">
          Pip puts on the serious glasses, asks the questions, and writes you an honest report.
        </p>
      </section>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <StartInterview
          open={pipCanTalk()}
          tracks={Object.values(COMPANIES).map(({ style: _, ...t }) => t)}
        />
        <p className="mt-8 max-w-[75ch] text-[13px] text-soft">
          These are simulations based on how candidates commonly describe each style. Outloud has no
          connection to these companies, and real formats change. Ask your recruiter what to expect.
        </p>
      </div>
    </main>
  );
}
