'use client';
import { useEffect, useState } from 'react';
import type { QuestState } from '@/lib/arcade/quests';
import { sounds } from '@/lib/sounds';
import { Check } from '../icons';

/** Today's three quests. With `before`, the bars fill from where they were. */
export function Quests({ quests, before }: { quests: QuestState[]; before?: QuestState[] }) {
  const [now, setNow] = useState(!before);
  useEffect(() => {
    const t = setTimeout(() => setNow(true), 450);
    if (!before) return () => clearTimeout(t);
    // Each bar that moves says so, and one that gets full rings.
    const later = quests.flatMap((q, i) =>
      q.at === before[i]?.at
        ? []
        : [setTimeout(() => (q.at >= q.goal ? sounds.full() : sounds.notch(i * 2)), 560 + i * 170)],
    );
    return () => {
      clearTimeout(t);
      later.forEach(clearTimeout);
    };
  }, [quests, before]);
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
