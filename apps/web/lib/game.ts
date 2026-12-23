import { type Problem, Rng, seedFrom } from '@outloud/problems/shared';

export type GameMode = 'pattern' | 'code';

export const MODES: Record<GameMode, { name: string; short: string; about: string }> = {
  pattern: {
    name: 'Pattern duel',
    short: 'Pattern',
    about: 'Sixty seconds. Name the pattern behind each problem faster than your opponent.',
  },
  code: {
    name: 'Code duel',
    short: 'Code',
    about: 'One problem, two players. First accepted solution wins.',
  },
};

/** How long a duel lasts, after a three second countdown. */
export const COUNTDOWN_MS = 3000;
export const PATTERN_MS = 60_000;
export const codeDuelMs = (level: Problem['difficulty']) => (level === 'Easy' ? 15 : 22) * 60_000;
/** A pattern sprint. */
export const SPRINT_MS = 60_000;
export const SPRINT_MISSES = 3;
/** After a wrong answer, the next one waits this long, so guessing doesn't pay. */
export const WRONG_PAUSE_MS = 1200;

export const START_RATING = 1000;

export const LEAGUES = [
  { name: 'Bronze', from: 0 },
  { name: 'Silver', from: 1100 },
  { name: 'Gold', from: 1300 },
  { name: 'Platinum', from: 1500 },
  { name: 'Diamond', from: 1700 },
  { name: 'Master', from: 1900 },
] as const;
export type League = (typeof LEAGUES)[number];

export function leagueOf(rating: number) {
  let at = 0;
  for (let i = 0; i < LEAGUES.length; i++) if (rating >= (LEAGUES[i] as League).from) at = i;
  const now = LEAGUES[at] as League;
  const next = LEAGUES[at + 1];
  return {
    ...now,
    level: at,
    next,
    /** How far through this league, from 0 to 1. */
    progress: next ? (rating - now.from) / (next.from - now.from) : 1,
  };
}

/** Elo. New players move faster, so they reach their level in a few games. */
export function rate(mine: number, theirs: number, score: 0 | 0.5 | 1, games: number) {
  const expected = 1 / (1 + 10 ** ((theirs - mine) / 400));
  const k = games < 10 ? 40 : 24;
  return Math.max(100, Math.round(mine + k * (score - expected)));
}

/** How long and how well the bot plays, decided up front so the server never has to run it. */
export function patternBot(rating: number, seed: number) {
  const rng = new Rng(seed ^ 0x5bd1e995);
  const skill = Math.min(1, Math.max(0, (rating - 700) / 1200));
  const answers: { at: number; right: boolean }[] = [];
  let at = 0;
  for (;;) {
    at += Math.round(2600 + (1 - skill) * 4200 + rng.next() * 2600);
    const right = rng.next() < 0.55 + skill * 0.38;
    if (!right) at += WRONG_PAUSE_MS;
    if (at > PATTERN_MS) break;
    answers.push({ at, right });
  }
  return answers;
}

/** When the bot would be accepted, or null if it runs out of time. */
export function codeBot(rating: number, seed: number, level: Problem['difficulty']) {
  const rng = new Rng(seed ^ 0x27d4eb2f);
  const skill = Math.min(1, Math.max(0, (rating - 700) / 1200));
  const limit = codeDuelMs(level);
  if (rng.next() > 0.6 + skill * 0.35) return null;
  return Math.round(limit * (0.32 + (1 - skill) * 0.45 + rng.next() * 0.22));
}

/** The score a bot has at a moment, and when it last went up. */
export function botScore(answers: { at: number; right: boolean }[], upTo: number) {
  let score = 0;
  let at: number | undefined;
  for (const a of answers) {
    if (a.at > upTo) break;
    if (a.right) {
      score++;
      at = a.at;
    }
  }
  return { score, at };
}

const BOT_NAMES = ['Pip bot', 'Pip bot', 'Pip bot'];
export const botName = (seed: number) => BOT_NAMES[seed % BOT_NAMES.length] as string;

const ADJECTIVES = 'Brave Quiet Swift Clever Lucky Sunny Bold Calm Keen Merry Witty Nimble'.split(
  ' ',
);
const ANIMALS = 'Otter Fox Owl Heron Lynx Panda Koala Falcon Gecko Badger Robin Tapir'.split(' ');
/** A friendly name for a guest, the same every time for the same id. */
export function guestName(id: string) {
  const h = seedFrom(id);
  return `${ADJECTIVES[h % ADJECTIVES.length]} ${ANIMALS[(h >>> 8) % ANIMALS.length]}`;
}
/** "Asha Verma" becomes "Asha V." on public boards. */
export function publicName(full: string) {
  const [first = '', ...rest] = full.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0]?.toUpperCase()}.` : first;
}

/** Today's date in UTC, such as 2026-12-23. Everyone shares one daily problem. */
export const utcDay = (at = new Date()) => at.toISOString().slice(0, 10);
