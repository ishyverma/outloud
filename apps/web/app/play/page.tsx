import type { Metadata } from 'next';
import { Hub } from '@/components/hub';
import { currentLearner } from '@/lib/server/learner';
import { learningState } from '@/lib/server/learning';

export const metadata: Metadata = { title: 'Play' };
export const dynamic = 'force-dynamic';

export default async function Play({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const me = await currentLearner();
  const { wins } = await learningState();
  const gone = (await searchParams).invite === 'gone';
  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6">
      {gone && (
        <p role="alert" className="mb-4 rounded-2xl bg-bad-tint px-5 py-3 text-bad">
          That challenge link has been used or has expired. Ask your friend for a new one.
        </p>
      )}
      <h1 className="sr-only">Play</h1>
      <Hub me={me} wins={wins} />
    </main>
  );
}
