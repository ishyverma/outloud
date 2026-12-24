import Link from 'next/link';
import { MOST_SHIELDS } from '@/lib/wins';
import { Flame } from './flame';
import { Piece } from './pieces';
import { Pip } from './pip';
import { WeekBar } from './week-bar';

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
        <Flame lit={Boolean(streak)} className="size-24" />
        <p>
          <span className="block font-display text-6xl leading-[0.85] font-extrabold tracking-[-0.04em] tabular-nums">
            {streak}
          </span>
          <span className="mt-1.5 block text-white/75">
            {streak === 1 ? 'day' : 'days'} in a row
          </span>
        </p>
      </div>
      <div className="max-w-md self-center [--color-raised:rgb(255_255_255/0.12)] [--color-soft:rgb(255_255_255/0.6)] [--color-streak:#ffb02e]">
        <WeekBar week={week} />
      </div>
      <p className="max-w-[52ch] self-end text-white/80 sm:col-span-2">
        {saved
          ? `A shield covered ${long.format(new Date(saved.day))} for you. `
          : !today && streak
            ? 'One game today keeps it going. '
            : ''}
        {shields
          ? `You have ${shields} ${shields === 1 ? 'shield' : 'shields'}. Miss a day and one is used for you.`
          : 'No shields left. Seven days of practice earns one.'}
        {shields < MOST_SHIELDS && shields > 0 && ' Every seventh day earns another.'}{' '}
        <Link href="/streak" className="font-semibold text-white underline underline-offset-4">
          See your streak
        </Link>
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
