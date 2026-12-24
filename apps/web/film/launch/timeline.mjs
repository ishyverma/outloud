/**
 * The launch film. One story in one breath: a tower of problems falls on Pip, Pip
 * shouts, and the shout turns night into a world where every idea is something to
 * play on. The tune has 120 beats a minute, so every landing is on a beat.
 */
export const LENGTH = 41;
export const FPS = 60;
export const AT = {
  look: 1.9,
  fall: 2.45,
  slow: 2.95,
  shout: 3.75,
  /** The path: where each hop lands. The last one is a springboard. */
  hops: [5.5, 6, 6.5, 7, 7.5, 8, 8.5],
  /** The stack: landing on it, blocks sliding in, blocks shooting out, and off again. */
  stack: 9.25,
  push: [9.75, 10.25, 10.75, 11.25],
  pop: [11.75, 12, 12.25, 12.5],
  flip: 12.75,
  /** Binary search: each landing throws away half of what is left. */
  halve: [13.5, 14.25, 15],
  found: 15.75,
  duel: 16.4,
  /** The race: when each racer lands. Pip starts late and catches up. */
  race: [17, 17.5, 18, 18.5, 19, 19.5],
  finish: 19.5,
  phone: 20.6,
  land: 21.25,
  submit: 23.4,
  accepted: 23.75,
  dive: 25,
  say: 26.5,
  untangle: 27.25,
  ring: 28.25,
  light: 29,
  streak: 29.5,
  chest: 33,
  open: 34,
  gather: 36,
  logo: 37,
  link: 38.25,
};
/** Name, time, words and mood. The voice is the site's own. */
export const LINES = [
  ['bored', 0.55, 'Five hundred more problems?', 'calm'],
  ['shout', 3.7, "Let's play!", 'surprised'],
  ['path', 5.35, 'Learn algorithms, one hop at a time.', 'happy'],
  ['stack', 9.4, 'Stack it up.', 'happy'],
  ['pop', 11.7, 'And pop!', 'surprised'],
  ['half', 13.38, 'Half.', 'happy'],
  ['again', 14.3, 'Half again.', 'happy'],
  ['found', 15.65, 'Found it!', 'surprised'],
  ['duel', 16.6, 'Race real people.', 'happy'],
  ['code', 21.2, 'Write real code.', 'happy'],
  ['stuck', 25.3, 'Stuck? Just think out loud.', 'curious'],
  ['streak', 30.2, 'Keep your flame alive.', 'happy'],
  ['chest', 33.2, 'And open the chest!', 'happy'],
  ['end', 37.7, "I'm Pip. Come and play!", 'happy'],
];
/** The one line at the top, for people who watch without sound. */
export const WORDS = [
  [0.7, 2.6, '500 more problems?'],
  [5.2, 8.6, 'Learn algorithms, one hop at a time'],
  [9.35, 11.5, 'Stack it up'],
  [11.65, 12.8, 'and pop!'],
  [12.95, 13.45, 'Find 38'],
  [13.5, 14.1, 'Half'],
  [14.15, 15.4, 'Half again'],
  [15.7, 16.4, 'Found it!'],
  [16.7, 20.3, 'Race real people'],
  [21.2, 22.7, 'Write real code'],
  [23.8, 24.9, 'Accepted!'],
  [25.4, 28.9, 'Stuck? Just think out loud'],
  [30.1, 32.8, 'Keep your flame alive'],
  [33.2, 35.9, 'Open the chest'],
];
/** Each shape: name, width, height. */
export const SHAPES = [
  ['launch-wide', 1920, 1080],
  ['launch-tall', 1080, 1920],
];
