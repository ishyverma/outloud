import 'server-only';
import { PROBLEMS, type Problem, seedFrom } from '@outloud/problems';

const DAILY_POOL = PROBLEMS.filter((p) => p.difficulty !== 'Hard' && p.sheets.length > 0);
/** The same problem for everyone on a day, and never the same two days running. */
export function dailyProblem(day: string): Problem {
  const pick = (d: string) => DAILY_POOL[seedFrom(`daily:${d}`) % DAILY_POOL.length] as Problem;
  const yesterday = new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const p = pick(day);
  return p.slug === pick(yesterday).slug
    ? (DAILY_POOL[(DAILY_POOL.indexOf(p) + 1) % DAILY_POOL.length] as Problem)
    : p;
}

/** A problem for a code duel: easier for newer players, never Hard. */
export function duelProblem(seed: number, rating: number): Problem {
  const level = rating < 1150 ? 'Easy' : 'Medium';
  const pool = PROBLEMS.filter((p) => p.difficulty === level && p.sheets.length > 0);
  return pool[seed % pool.length] as Problem;
}
