import { Check } from './icons';
import { Piece } from './pieces';

const letters = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });

/**
 * The last seven days. Days in a row melt into one bar, which is a better picture
 * of a streak than seven dots. With `landing`, today is left open for something
 * else to fill in.
 */
export function WeekBar({
  week,
  landing = false,
  landed = true,
}: {
  week: { day: string; active: boolean; saved: boolean }[];
  landing?: boolean;
  landed?: boolean;
}) {
  const last = week.length - 1;
  const on = (i: number) =>
    Boolean(week[i] && (week[i].active || week[i].saved) && (i < last || !landing || landed));
  return (
    <ol className="flex w-full">
      {week.map((d, i) => {
        const now = i === last;
        const lit = on(i);
        return (
          <li key={d.day} className="grid flex-1 justify-items-center gap-2">
            <span className={`text-[14px] font-semibold ${now ? 'text-streak' : 'text-soft'}`}>
              {letters.format(new Date(d.day)).slice(0, 2)}
            </span>
            <span className="relative grid h-9 w-full place-items-center">
              {!lit && <span className="absolute size-8 rounded-full bg-raised" />}
              {lit && (
                <span
                  className={`week-fill absolute inset-y-0 ${on(i - 1) ? '-left-px' : 'left-[calc(50%-1.125rem)] rounded-l-full'} ${on(i + 1) ? '-right-px' : 'right-[calc(50%-1.125rem)] rounded-r-full'}`}
                  data-new={(now && landing) || undefined}
                />
              )}
              {lit && !d.saved && (
                <Check className="relative size-5 text-white [stroke-width:3.800]" />
              )}
              {d.saved && <Piece name="shield" className="relative size-7" />}
              {now && landing && !landed && <span className="week-token" aria-hidden="true" />}
              <span className="sr-only">
                {d.active ? 'practised' : d.saved ? 'saved by a shield' : 'not practised'}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
