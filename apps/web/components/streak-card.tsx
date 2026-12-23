import { MOST_SHIELDS } from '@/lib/wins';
import { Piece } from './pieces';
import { Pip } from './pip';

const name = new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' });
const long = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' });

/** The streak, the week behind it, and the shields that keep it when life gets in the way. */
export function StreakCard({
  streak,
  shields,
  week,
}: {
  streak: number;
  shields: number;
  week: { day: string; active: boolean; saved: boolean }[];
}) {
  const saved = week.filter((d) => d.saved).at(-1);
  const today = week.at(-1)?.active;
  return (
    <section className="tile relative grid min-h-60 gap-x-8 gap-y-6 bg-ink p-7 text-white sm:grid-cols-[auto_1fr] sm:pr-60">
      <div className="flex items-center gap-4">
        <Piece name="flame" className={`size-20 ${streak ? '' : 'opacity-35 grayscale'}`} />
        <p>
          <span className="block font-display text-6xl leading-[0.85] font-extrabold tracking-[-0.04em] tabular-nums">
            {streak}
          </span>
          <span className="mt-1.5 block text-white/75">
            {streak === 1 ? 'day' : 'days'} in a row
          </span>
        </p>
      </div>
      <ol className="flex items-center gap-1.5 sm:gap-2 lg:gap-3">
        {week.map((d) => (
          <li key={d.day} className="grid justify-items-center gap-1.5">
            <span
              className={`grid size-9 place-items-center lg:size-12 rounded-full ${d.active ? 'bg-pip' : d.saved ? 'bg-white/12' : 'border-2 border-white/15'}`}
            >
              {d.active && <Piece name="flame" className="size-5 lg:size-7" />}
              {d.saved && <Piece name="shield" className="size-6 lg:size-8" />}
              <span className="sr-only">
                {long.format(new Date(d.day))}:{' '}
                {d.active ? 'practised' : d.saved ? 'saved by a shield' : 'nothing yet'}
              </span>
            </span>
            <span aria-hidden="true" className="text-[12px] text-white/60">
              {name.format(new Date(d.day))}
            </span>
          </li>
        ))}
      </ol>
      <p className="max-w-[52ch] self-end text-white/80 sm:col-span-2">
        {saved
          ? `A shield covered ${long.format(new Date(saved.day))} for you. `
          : !today && streak
            ? 'One game today keeps it going. '
            : ''}
        {shields
          ? `You have ${shields} ${shields === 1 ? 'shield' : 'shields'}. Miss a day and one is used for you.`
          : 'No shields left. Seven days of practice earns one.'}
        {shields < MOST_SHIELDS && shields > 0 && ' Every seventh day earns another.'}
      </p>
      <span className="absolute -right-3 -bottom-14 max-sm:hidden" aria-hidden="true">
        <Pip mood={streak ? 'happy' : 'caring'} className="size-60" />
        {shields > 0 && (
          <Piece name="shield" className="absolute! bottom-13 left-1/2 size-28 -translate-x-1/2" />
        )}
      </span>
    </section>
  );
}
