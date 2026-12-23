import { expect, it } from 'vitest';
import { readDrawing } from '../lib/drawing';
import { FACES, moodIn, TUTOR_MOODS, withoutMood } from '../lib/moods';
import { newRounds } from '../lib/server/rounds';
import { SpokenReply } from '../lib/voice/sentences';
import { pointsFor, streaks, weekOf } from '../lib/wins';

it('counts days in a row, and today is not over yet', () => {
  const days = new Set(['2026-12-30', '2026-12-31', '2027-01-01']);
  expect(streaks(days, '2027-01-01').streak).toBe(3);
  expect(streaks(days, '2027-01-02')).toMatchObject({ streak: 3, shields: 1 });
  expect(weekOf(days, '2027-01-02').map((d) => d.active)).toEqual([
    false,
    false,
    false,
    true,
    true,
    true,
    false,
  ]);
});

it('gives half the points when most of the answer was read first', () => {
  expect([pointsFor('Easy', 0), pointsFor('Medium', 2), pointsFor('Hard', 3)]).toEqual([
    10, 20, 20,
  ]);
});

it('reads the mood and never shows or says it', () => {
  expect(moodIn('[mood:proud] Yes!')).toBe('proud');
  expect(moodIn('[mood:furious] No')).toBeUndefined();
  for (const part of ['[', '[mo', '[mood:', '[mood:pro']) expect(withoutMood(part)).toBe('');
  expect(withoutMood('Look at [1, 2')).toBe('Look at [1, 2');
  const text = '[mood:proud] You found it. What is next?';
  for (const size of [1, 4, 99]) {
    const reply = new SpokenReply();
    const said: string[] = [];
    for (let i = 0; i < text.length; i += size) said.push(...reply.push(text.slice(i, i + size)));
    said.push(...reply.push('', true));
    expect(said).toEqual(['You found it.', 'What is next?']);
  }
  for (const m of TUTOR_MOODS) expect(FACES[m]).toBeDefined();
});

it('accepts a drawing only when it makes sense', () => {
  expect(readDrawing('{"steps":[{"cells":[3,"a"],"marks":{"i":0}}]}')?.steps[0]?.cells).toEqual([
    '3',
    'a',
  ]);
  expect(readDrawing('{"steps":[{"cells":[3')).toBeUndefined();
  expect(readDrawing('{"steps":[]}')).toBeUndefined();
});

it('always has enough fair options for a pattern question', () => {
  for (const r of newRounds(11)) {
    expect(new Set(r.options).size).toBe(4);
    expect(r.options).toContain(r.answer);
  }
});

it('uses a shield for a missed day, and breaks when they run out', () => {
  const three = new Set(['2026-12-30', '2026-12-31', '2027-01-01']);
  const missedOne = streaks(three, '2027-01-03');
  expect(missedOne).toMatchObject({ streak: 3, shields: 0 });
  expect([...missedOne.saved]).toEqual(['2027-01-02']);
  expect(streaks(three, '2027-01-04').streak).toBe(0);
  // Coming back starts fresh, with a new shield.
  expect(streaks(new Set([...three, '2027-01-05']), '2027-01-05')).toMatchObject({
    streak: 1,
    longest: 3,
    shields: 1,
  });
});

it('earns a second shield after seven days, and never more than two', () => {
  const run = (n: number) =>
    new Set(
      Array.from({ length: n }, (_, i) =>
        new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
      ),
    );
  expect(streaks(run(6), '2026-01-06').shields).toBe(1);
  expect(streaks(run(7), '2026-01-07').shields).toBe(2);
  expect(streaks(run(30), '2026-01-30')).toMatchObject({ streak: 30, shields: 2 });
  expect(streaks(new Set(), '2026-01-30')).toMatchObject({ streak: 0, longest: 0, shields: 1 });
});
