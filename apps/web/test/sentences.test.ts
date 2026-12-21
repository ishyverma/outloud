import { expect, it } from 'vitest';
import { speakable, takeSentences } from '../lib/voice/sentences';

it('releases a sentence only when it is finished', () => {
  expect(takeSentences('Good. What nex')).toEqual({ ready: ['Good.'], rest: ' What nex' });
  expect(takeSentences('It runs in 1.5 seconds')).toEqual({
    ready: [],
    rest: 'It runs in 1.5 seconds',
  });
  expect(takeSentences('One! Two? Three. ').ready).toEqual(['One!', 'Two?', 'Three.']);
});

it('leaves code and markdown out of speech', () => {
  expect(speakable('Use a **map**.\n```py\nx = 1\n```\nThen `return`.')).toBe(
    'Use a map. Then return.',
  );
});
