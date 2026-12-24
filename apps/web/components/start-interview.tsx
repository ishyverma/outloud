'use client';
import type { CompanyTrack } from '@outloud/problems';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client';

export function StartInterview({
  tracks,
  open,
}: {
  tracks: Omit<CompanyTrack, 'style'>[];
  /** False where Pip can't talk, since there is no interview without an interviewer. */
  open: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState('');

  async function start(company: string) {
    setBusy(company);
    setError('');
    try {
      const { id } = await post<{ id: string }>('/api/interviews', { company });
      router.push(`/interview/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(undefined);
    }
  }
  return (
    <>
      <ul className="mt-3 grid gap-3 sm:mt-5 sm:gap-5 md:grid-cols-2">
        {tracks.map((t, i) => (
          <li
            key={t.slug}
            className={`tile flex min-h-60 flex-col p-7 ${i === 0 || i === 3 ? 'paper' : i === 1 ? 'bg-ink text-white' : 'bg-sky text-ink'}`}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-[2.8rem] leading-[0.9] font-extrabold tracking-[-0.03em]">
                {t.name}
              </h2>
              <p className="shrink-0 pt-1 font-medium">{t.minutes} minutes</p>
            </div>
            <p className="mt-4 max-w-[38ch] text-[1.02rem]">{t.format}</p>
            <button
              type="button"
              className="btn btn-pip mt-auto h-12 self-start rounded-full px-7 text-base"
              disabled={!open || Boolean(busy)}
              onClick={() => start(t.slug)}
              aria-label={`Start the ${t.name} interview`}
            >
              {!open ? 'Soon' : busy === t.slug ? 'Starting' : 'Start'}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-4 text-bad">
          {error}
        </p>
      )}
    </>
  );
}
