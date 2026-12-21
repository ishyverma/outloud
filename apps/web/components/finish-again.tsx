'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { finalAnswers, post } from '@/lib/client';

/** Shown when an interview ended but its report could not be written. */
export function FinishAgain({ id }: { id: string }) {
  const router = useRouter();
  const [state, setState] = useState<'ready' | 'busy' | string>('ready');
  return (
    <div className="mt-6 rounded-xl bg-paper p-5">
      <p>The interview is saved, but the report hasn't been written yet.</p>
      <button
        type="button"
        className="btn btn-main mt-4"
        disabled={state === 'busy'}
        onClick={async () => {
          setState('busy');
          try {
            await post(`/api/interviews/${id}/finish`, { answers: finalAnswers(id) });
            router.refresh();
          } catch (e) {
            setState((e as Error).message);
          }
        }}
      >
        {state === 'busy' ? 'Writing the report' : 'Write the report'}
      </button>
      {state !== 'busy' && state !== 'ready' && (
        <p role="alert" className="mt-3 text-fail">
          {state}
        </p>
      )}
    </div>
  );
}
