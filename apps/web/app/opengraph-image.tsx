import { CARD, card } from '@/lib/server/card';

export const alt = 'Outloud. Data structures and algorithms, as a game.';
export const size = CARD;
export const contentType = 'image/png';

export default () =>
  card(['Learn it.', 'Duel it.', 'Climb.'], 'Data structures and algorithms, as a game');
