import type { Pattern } from '@outloud/problems/shared';
import { Check } from './icons';

/** A tiny picture of how each pattern works. */
const PICTURES: Record<Pattern, string> = {
  'Arrays and hashing': 'M4 9h16v6H4zM9.300 9v6M14.700 9v6',
  Strings: 'M5 18L9.500 6 14 18M6.500 14h6M17 10v8M17 14a2.500 2.500 0 1 1 0 .1',
  'Two pointers': 'M4 12h6M7.500 9l3 3-3 3M20 12h-6M16.500 9l-3 3 3 3',
  'Sliding window': 'M7 6h10v12H7zM3 9v6M21 9v6M12 10v4',
  Stack: 'M5 17h14M5 12h14M5 7h14',
  'Binary search': 'M4 12h16M12 6v12M8 9v6M16 9v6',
  'Linked list': 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6',
  Trees: 'M12 6L6 13M12 6l6 7M6 13l-2 5M6 13l3 5M18 13v5',
  Heaps: 'M12 4l8 15H4zM8 12h8',
  Intervals: 'M4 7h9M9 12h11M5 17h7',
  Greedy: 'M4 18h4v-4h4v-4h4V6h4',
  Matrix: 'M5 5h14v14H5zM5 12h14M12 5v14',
  Graphs: 'M6 7l12 3M6 7l4 11M18 10l-8 8M6 7h.01M18 10h.01M10 18h.01',
  Backtracking: 'M5 19V9a4 4 0 0 1 4-4h6a4 4 0 0 1 0 8H9M12 10l-3 3 3 3',
  'Dynamic programming': 'M5 19v-4M10 19v-7M15 19V9M20 19V5',
  Tries: 'M12 5v5M12 10l-6 4M12 10l6 4M6 14v5M18 14v5',
  'Math and bits': 'M8 6v5M5.500 8.500h5M14 8.500h5M6 15l4 4M10 15l-4 4M14 17h5',
};

const spot = (i: number, across: number, count: number) => {
  const row = Math.floor(i / across);
  const back = row % 2 === 1;
  const step = i % across;
  const to = i === count - 1 ? '' : step === across - 1 ? 'down' : back ? 'left' : 'right';
  return { col: back ? across - step : step + 1, row: row + 1, to };
};

export function Path({
  stops,
  here,
  onOpen,
}: {
  stops: { name: Pattern; done: number; total: number }[];
  here: Pattern;
  onOpen: (p: Pattern) => void;
}) {
  return (
    <ol className="path isolate pt-7">
      {stops.map(({ name, done, total }, i) => {
        const wide = spot(i, 6, stops.length);
        const slim = spot(i, 3, stops.length);
        const now = name === here;
        return (
          <li
            key={name}
            className="stop"
            data-to6={wide.to}
            data-to3={slim.to}
            data-done={done === total || undefined}
            style={{
              ['--col6' as string]: wide.col,
              ['--row6' as string]: wide.row,
              ['--col3' as string]: slim.col,
              ['--row3' as string]: slim.row,
            }}
          >
            <button
              type="button"
              onClick={() => onOpen(name)}
              aria-current={now ? 'step' : undefined}
              className="stop-face flex w-full flex-col items-center rounded-2xl text-center"
            >
              <span
                className={`stop-disc relative grid size-20 place-items-center rounded-full ${done === total ? 'bg-pip text-pip-ink [--edge:var(--pip-edge)]' : now ? 'bg-[#ffc233] text-ink [--edge:#c98a12]' : 'bg-raised [--edge:var(--thick)]'}`}
              >
                {now && (
                  <span className="bob absolute -top-9 z-10 rounded-xl bg-text px-3 py-1 font-display text-[13px] font-bold whitespace-nowrap text-bg after:absolute after:-bottom-1 after:left-1/2 after:size-3 after:-translate-x-1/2 after:rotate-45 after:rounded-[3px] after:bg-text">
                    {done ? 'Keep going' : 'Start here'}
                  </span>
                )}
                <svg viewBox="0 0 72 72" aria-hidden="true" className="absolute inset-0 -rotate-90">
                  <circle
                    cx="36"
                    cy="36"
                    r="33.500"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={done && done < total ? 0.14 : 0}
                    strokeWidth="5"
                  />
                  <circle
                    cx="36"
                    cy="36"
                    r="33.500"
                    fill="none"
                    stroke="var(--pip)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 - (100 * done) / total}
                    opacity={done ? 1 : 0}
                    className="ring"
                  />
                </svg>
                {done === total ? (
                  <Check className="size-8" />
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.200"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={PICTURES[name]} />
                  </svg>
                )}
              </span>
              <span className="mt-5 leading-tight font-semibold">{name}</span>
              <span className="text-[13px] text-soft tabular-nums">
                {done} of {total}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
