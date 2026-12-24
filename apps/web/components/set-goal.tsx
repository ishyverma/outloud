'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { goalsFrom } from '@/lib/wins';
import { Goal } from './goal';

/** On the streak page: a button that turns into the goal picker. */
export function SetGoal({ streak, reached }: { streak: number; reached: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!goalsFrom(streak).length)
    return <h2 className="text-xl">There is no goal left that is big enough for you.</h2>;
  if (open)
    return (
      <div className="arrive text-center">
        <Goal
          streak={streak}
          onDone={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      </div>
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="text-xl">{reached ? 'You reached your goal' : 'No goal yet'}</h2>
        <p className="mt-0.5 text-soft">
          {reached ? 'Pick the next one while it is warm.' : 'Pick a number of days and go for it.'}
        </p>
      </div>
      <button
        type="button"
        className="btn btn-pip h-12 rounded-2xl px-6"
        onClick={() => setOpen(true)}
      >
        Pick a goal
      </button>
    </div>
  );
}
