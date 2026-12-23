import { describe, expect, it } from 'vitest';
import {
  pointedLines,
  readable,
  SpokenReply,
  soundsUnfinished,
  speakable,
  takeSentences,
} from '../lib/voice/sentences';
import { FRAME, TurnTaker } from '../lib/voice/turns';

it('releases a sentence only when it is finished', () => {
  expect(takeSentences('Good. What nex')).toEqual({ ready: ['Good.'], rest: ' What nex' });
  expect(takeSentences('It runs in 1.5 seconds')).toEqual({
    ready: [],
    rest: 'It runs in 1.5 seconds',
  });
  expect(takeSentences('One! Two? Three. ').ready).toEqual(['One!', 'Two?', 'Three.']);
});

it('turns written text into something a voice can say', () => {
  expect(speakable('Use a **map**.\n```py\nx = 1\n```\nThen `return`.')).toBe(
    'Use a map. Then return.',
  );
  expect(speakable('That is O(n log n), not O(n²).')).toBe(
    'That is O of n log n, not O of n squared.',
  );
  expect(speakable('Is `gift_card[i] <= 3` on [L4-6]?')).toBe(
    'Is gift card at i is at most 3 on lines 4 to 6?',
  );
});

it('never reads code aloud, however the reply is cut up', () => {
  const text = 'Try this. Look:\n```js\nlet a = 1. Then b\n```\nWhat does it print?';
  for (const size of [1, 2, 3, 7, 200]) {
    const reply = new SpokenReply();
    const said: string[] = [];
    for (let i = 0; i < text.length; i += size) said.push(...reply.push(text.slice(i, i + size)));
    said.push(...reply.push('', true));
    expect(said.join(' ')).toBe('Try this. Look: What does it print?');
  }
});

it('starts speaking at the first clause, then goes sentence by sentence', () => {
  const reply = new SpokenReply();
  expect(reply.push('Two loops would work here, and it is slow, tr')).toEqual([
    'Two loops would work here,',
  ]);
  expect(reply.push('ue. Next, we')).toEqual(['and it is slow, true.']);
});

it('finds the lines the tutor points at', () => {
  expect(pointedLines('Look at [L4], then [L6-8].')).toEqual([6, 8]);
  expect(pointedLines('Nothing here')).toBeUndefined();
  expect(readable('See [L4] and [L6')).toBe('See line 4 and ');
});

it('waits for someone who is still thinking', () => {
  expect(soundsUnfinished('I would use a hash map because')).toBe(true);
  expect(soundsUnfinished('So, um')).toBe(true);
  expect(soundsUnfinished('I would use a hash map.')).toBe(false);
});

describe('turn taking', () => {
  const run = (t: TurnTaker, speech: number, n: number) =>
    Array.from({ length: n }, () => t.push(new Float32Array(FRAME), speech)).filter(Boolean);

  it('starts, pauses and ends', () => {
    const t = new TurnTaker();
    expect(run(t, 0, 40)).toEqual([]);
    expect(run(t, 0.9, 5)).toEqual(['start']);
    expect(run(t, 0, 20)).toEqual(['pause']);
    expect(run(t, 0, 45)[0]).toBe('end');
  });
  it('ignores a cough while the tutor talks but not a real interruption', () => {
    const t = new TurnTaker();
    t.tutorTalking = true;
    expect(run(t, 0.9, 5)).toEqual([]);
    run(t, 0, 10);
    expect(run(t, 0.9, 8)).toEqual(['start']);
  });
  it('cuts a very long turn instead of losing it', () => {
    const t = new TurnTaker();
    const events = run(t, 0.9, 900);
    expect(events).toContain('cut');
  });
});
