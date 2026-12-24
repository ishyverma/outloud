/**
 * The launch film is a game. Every feature is a level, the bar at the top fills up,
 * and it ends the way a game on the site ends. The tune runs at 120 beats a minute,
 * so every cut below falls on a beat.
 */
export const LENGTH = 48;
export const FPS = 60;
/** When each level starts, and the one after it. */
export const LEVELS = [
  { id: 'path', from: 4, to: 8 },
  { id: 'games', from: 8, to: 14 },
  { id: 'duel', from: 14, to: 18 },
  { id: 'code', from: 18, to: 22 },
  { id: 'talk', from: 22, to: 28 },
  { id: 'interview', from: 28, to: 31 },
  { id: 'streak', from: 31, to: 35 },
  { id: 'chest', from: 35, to: 39 },
  { id: 'table', from: 39, to: 42 },
];
export const AT = {
  wake: 2.4,
  play: 4,
  /** In the duel: the rival scores, then you do. */
  rival: 15.5,
  pick: 16.5,
  accepted: 20.5,
  say: 24.4,
  reply: 25.7,
  open: 37,
  end: 42,
  press: 45.75,
};
/** Name, time, words and mood. The voice is the site's own. */
export const LINES = [
  ['bored', 0.5, 'Five hundred more problems?', 'calm'],
  ['wake', 2.5, "No way. Let's play!", 'surprised'],
  ['path', 4.4, 'Follow the path, one stop at a time.', 'happy'],
  ['games', 8.3, 'Play seven tiny games.', 'happy'],
  ['duel', 14.3, 'Race real people.', 'happy'],
  ['code', 18.3, 'Then write real code.', 'happy'],
  ['stuck', 22.3, 'Stuck? Just think out loud.', 'curious'],
  ['yes', 25.8, 'Yes! What would you keep in it?', 'proud'],
  ['interview', 28.25, 'Ready for an interview?', 'curious'],
  ['chest', 35.3, 'Quests done. Open the chest!', 'happy'],
  ['table', 39.2, 'And climb the table!', 'happy'],
  ['end', 43.4, "I'm Pip. Come and play!", 'happy'],
];
/** Each shape: name, width, height. */
export const SHAPES = [
  ['launch-wide', 1920, 1080],
  ['launch-tall', 1080, 1920],
];
