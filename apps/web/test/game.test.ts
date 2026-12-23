import { describe, expect, it } from 'vitest';
import {
  botScore,
  codeBot,
  guestName,
  leagueOf,
  PATTERN_MS,
  patternBot,
  publicName,
  rate,
} from '../lib/game';
import { newRounds } from '../lib/server/rounds';

describe('ratings', () => {
  it('moves more for an upset than for an expected win', () => {
    const expected = rate(1200, 1000, 1, 30) - 1200;
    const upset = rate(1000, 1200, 1, 30) - 1000;
    expect(upset).toBeGreaterThan(expected);
    expect(rate(1000, 1000, 0.5, 30)).toBe(1000);
  });
  it('moves new players faster', () => {
    expect(rate(1000, 1000, 1, 0) - 1000).toBeGreaterThan(rate(1000, 1000, 1, 20) - 1000);
  });
  it('places a rating in a league', () => {
    expect(leagueOf(1000).name).toBe('Bronze');
    expect(leagueOf(1100).name).toBe('Silver');
    expect(leagueOf(1200).progress).toBeCloseTo(0.5);
    expect(leagueOf(2400).next).toBeUndefined();
  });
});

describe('duel questions', () => {
  it('gives both players the same questions from the same seed', () => {
    expect(newRounds(30, 42)).toEqual(newRounds(30, 42));
    expect(newRounds(30, 42)).not.toEqual(newRounds(30, 43));
  });
  it('never repeats a problem or a pattern back to back', () => {
    const r = newRounds(40, 7);
    expect(new Set(r.slice(0, 30).map((x) => x.slug)).size).toBe(30);
    for (let i = 1; i < r.length; i++) expect(r[i]?.answer).not.toBe(r[i - 1]?.answer);
    for (const x of r) expect(new Set(x.options).size).toBe(4);
  });
});

describe('the bot', () => {
  it('plays better at a higher rating, within the time', () => {
    const at = (rating: number) =>
      [1, 2, 3, 4, 5].reduce(
        (s, seed) => s + botScore(patternBot(rating, seed), PATTERN_MS).score,
        0,
      );
    expect(at(1600)).toBeGreaterThan(at(800));
    for (const a of patternBot(1000, 3)) expect(a.at).toBeLessThanOrEqual(PATTERN_MS);
  });
  it('is the same for the same seed', () => {
    expect(patternBot(1000, 9)).toEqual(patternBot(1000, 9));
    expect(codeBot(1000, 9, 'Easy')).toBe(codeBot(1000, 9, 'Easy'));
  });
});

it('names people kindly and briefly', () => {
  expect(guestName('a')).toBe(guestName('a'));
  expect(guestName('a')).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
  expect(publicName('Asha  Verma')).toBe('Asha V.');
  expect(publicName('Pip')).toBe('Pip');
});
