'use client';
import type { CompanyTrack } from '@outloud/problems';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client';

export function StartInterview({ tracks }: { tracks: Omit<CompanyTrack, 'style'>[] }) {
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
      <ul className="mt-8 overflow-hidden rounded-xl bg-paper">
        {tracks.map((t) => (
          <li
            key={t.slug}
            className="grid gap-x-8 gap-y-3 border-b border-wall p-5 last:border-0 sm:grid-cols-[9rem_1fr_auto] sm:items-center"
          >
            <h2 className="text-xl">{t.name}</h2>
            <p className="text-soft">
              {t.minutes} minutes. {t.format}
            </p>
            <button
              type="button"
              className="btn btn-main"
              disabled={Boolean(busy)}
              onClick={() => start(t.slug)}
              aria-label={`Start the ${t.name} interview`}
            >
              {busy === t.slug ? 'Starting' : 'Start'}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-4 text-fail">
          {error}
        </p>
      )}
    </>
  );
}
