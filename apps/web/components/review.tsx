import Link from 'next/link';
import { Check } from './icons';
import { Prose } from './prose';

export interface ReviewRow {
  slug: string;
  title: string;
  statement: string;
  pick: string;
  right: boolean;
  answer: string;
  why: string;
  them?: boolean;
}

/** Every question from a game, with the answer and why. The misses open by themselves. */
export function Review({ rows, them }: { rows: ReviewRow[]; them?: string }) {
  if (!rows.length) return null;
  const missed = rows.filter((r) => !r.right).length;
  return (
    <section className="text-left">
      <h2 className="text-3xl">What you can learn from it</h2>
      <p className="mt-1 text-soft">
        {missed
          ? `${missed} to look at again. Knowing why is what makes the next one quick.`
          : 'You got every one. Here is why each pattern fits.'}
      </p>
      <ul className="mt-4">
        {rows.map((r, i) => (
          <li key={`${r.slug}-${i}`} className="border-t border-line">
            <details open={!r.right} className="review group">
              <summary className="flex items-center gap-3 py-3.5">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${r.right ? 'bg-pip text-white' : 'bg-bad-tint text-bad'}`}
                >
                  {r.right ? <Check className="size-4" /> : '×'}
                  <span className="sr-only">{r.right ? 'Right' : 'Wrong'}</span>
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                <span className="text-[14px] text-soft">{r.answer}</span>
                <svg
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                  className="review-chevron size-3 shrink-0 text-soft"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.800"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 4l4 4 4-4" />
                </svg>
              </summary>
              <div className="grid gap-3 pb-5 pl-10">
                <Prose>{r.statement}</Prose>
                <div className="rounded-2xl bg-panel px-4 py-3">
                  <p className="font-medium">
                    {r.right ? `Yes, ${r.answer}.` : `It's ${r.answer}, not ${r.pick}.`}
                  </p>
                  <div className="mt-1 text-soft">
                    <Prose>{r.why}</Prose>
                  </div>
                </div>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
                  <Link href={`/problems/${r.slug}`} className="link underline">
                    Solve it with Pip
                  </Link>
                  {them && r.them !== undefined && (
                    <span className="text-soft">
                      {them} {r.them ? 'got this one' : 'missed it'}
                    </span>
                  )}
                </p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
