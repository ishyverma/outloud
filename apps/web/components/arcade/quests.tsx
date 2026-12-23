'use client';
import { useEffect, useState } from 'react';
import type { QuestState } from '@/lib/arcade/quests';
import { Check } from '../icons';

/** Today's three quests. With `before`, the bars fill from where they were. */
export function Quests({ quests, before }: { quests: QuestState[]; before?: QuestState[] }) {
  const [now, setNow] = useState(!before);
  useEffect(() => {
    const t = setTimeout(() => setNow(true), 450);
    return () => clearTimeout(t);
  }, []);
  return (
    <ul className="grid gap-5">
      {quests.map((q, i) => {
        const at = now ? q.at : (before?.[i]?.at ?? q.at);
        const full = at >= q.goal;
        return (
          <li key={q.id}>
            <p className="flex justify-between gap-3">
              <span className="font-medium">{q.name}</span>
              <span className="shrink-0 text-soft tabular-nums">
                {at} / {q.goal}
              </span>
            </p>
            <div className="mt-2 flex items-center gap-3">
              <div className="gauge flex-1">
                <span style={{ ['--at' as string]: at / q.goal }} />
              </div>
              <span
                className={`grid size-7 place-items-center rounded-full ${full ? 'score-pop bg-pip text-white' : 'bg-raised text-transparent'}`}
              >
                <Check className="size-4" />
                <span className="sr-only">{full ? 'Done' : 'Not done yet'}</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
