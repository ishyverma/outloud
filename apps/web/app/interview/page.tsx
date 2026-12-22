import { COMPANIES } from '@outloud/problems';
import type { Metadata } from 'next';
import { StartInterview } from '@/components/start-interview';

export const metadata: Metadata = { title: 'Mock interviews' };

export default function InterviewPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-4xl sm:text-5xl">Choose an interview</h1>
      <p className="mt-4 max-w-[60ch] text-lg text-soft">
        The interviewer talks, listens and watches your code. At the end you get a report that backs
        its scores with your own words.
      </p>
      <StartInterview tracks={Object.values(COMPANIES).map(({ style: _, ...t }) => t)} />
      <p className="mt-6 max-w-[70ch] text-[15px] text-soft">
        These are simulations based on how candidates commonly describe each style. Outloud has no
        connection to these companies, and real formats change. Ask your recruiter what to expect.
      </p>
    </main>
  );
}
