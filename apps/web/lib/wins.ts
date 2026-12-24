import type { Problem } from '@outloud/problems/shared';

/** A calendar day, such as 2026-12-23. */
export type Day = string;

const WORTH: Record<Problem['difficulty'], number> = { Easy: 10, Medium: 20, Hard: 40 };

/** Reading most of the answer first still earns something, but half as much. */
export const pointsFor = (level: Problem['difficulty'], biggestHint: number) =>
  WORTH[level] / (biggestHint >= 3 ? 2 : 1);

const before = (day: Day, n = 1): Day =>
  new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

const after = (day: Day) => before(day, -1);

export const MOST_SHIELDS = 2;
/** Practise this many days and you earn another shield. */
export const SHIELD_EVERY = 7;

/**
 * Days in a row. A streak starts with one shield and earns another every seven
 * days, up to two. A missed day uses one by itself, so a bad connection or a sick
 * day doesn't wipe out a month. Worked out from the days alone: nothing to buy.
 */
export function streaks(days: Set<Day>, today: Day) {
  let streak = 0;
  let longest = 0;
  let practised = 0;
  let shields = 1;
  const saved = new Set<Day>();
  const first = [...days].sort()[0];
  if (first)
    for (let d = first; d <= today; d = after(d)) {
      if (days.has(d)) {
        if (!streak) {
          practised = 0;
          shields = 1;
        }
        streak++;
        practised++;
        longest = Math.max(longest, streak);
        if (practised % SHIELD_EVERY === 0) shields = Math.min(MOST_SHIELDS, shields + 1);
      } else if (d !== today && streak) {
        // Today isn't missed until it is over.
        if (shields) {
          shields--;
          saved.add(d);
        } else streak = 0;
      }
    }
  return { streak, longest, shields: streak ? shields : 1, saved };
}

/** Days worth making a fuss about. */
export const BIG_DAYS = [3, 7, 14, 30, 50, 100, 200, 365, 500, 730, 1000];

const GOALS: Record<number, [name: string, say: string]> = {
  3: ['A good start', 'Three days? We can do that before lunch.'],
  7: ['A whole week', 'One week. I will keep the fire going.'],
  14: ['Two weeks', 'Fourteen days. That is starting to be a habit.'],
  30: ['A month', 'Thirty! I need to sit down.'],
  50: ['Fifty', 'Fifty days. People will ask you how.'],
  100: ['A hundred', 'Three digits. Now it is serious.'],
};
/** The next three goals above where someone is now. */
export const goalsFrom = (streak: number) =>
  BIG_DAYS.filter((d) => d > streak)
    .slice(0, 3)
    .map((days) => {
      const [name, say] = GOALS[days] ?? ['A legend', `${days} days. I believe you.`];
      return { days, name, say };
    });

/** One month as weeks from Monday, with gaps where it hasn't begun or is over. */
export function monthOf(month: string, days: Set<Day>, saved: Set<Day>) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const [y, m] = [first.getUTCFullYear(), first.getUTCMonth()];
  const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const blank = (first.getUTCDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((blank + count) / 7) * 7 }, (_, i) => {
    const n = i - blank + 1;
    if (n < 1 || n > count) return undefined;
    const day = `${month}-${String(n).padStart(2, '0')}`;
    return { day, on: days.has(day) || saved.has(day), saved: saved.has(day) };
  });
  const near = (by: number) => new Date(Date.UTC(y, m + by, 1)).toISOString().slice(0, 7);
  return {
    weeks: Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7)),
    before: near(-1),
    after: near(1),
  };
}

/** The last seven days, oldest first. */
export function weekOf(days: Set<Day>, today: Day, saved: Set<Day> = new Set()) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = before(today, 6 - i);
    return { day, active: days.has(day), saved: saved.has(day) };
  });
}
