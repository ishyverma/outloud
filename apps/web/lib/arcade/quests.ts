import { Rng, seedFrom } from '@outloud/problems/shared';
import type { PieceName } from '@/components/pieces';
import type { Day } from '../wins';
import type { GameId } from './rounds';

export interface Played {
  game: GameId;
  day: Day;
  right: number;
  total: number;
  /** The longest run of right answers. */
  combo: number;
}

/** Two for each right answer, and five more for a game without a mistake. */
export const pointsIn = (p: Pick<Played, 'right' | 'total'>) =>
  p.right * 2 + (p.right === p.total ? 5 : 0);

interface Quest {
  id: string;
  name: string;
  goal: number;
  done: (today: Played[]) => number;
}
const QUESTS: Quest[] = [
  {
    id: 'mix',
    name: 'Finish the daily mix',
    goal: 1,
    done: (p) => p.filter((x) => x.game === 'mix').length,
  },
  {
    id: 'kinds',
    name: 'Play 2 different little games',
    goal: 2,
    done: (p) => new Set(p.map((x) => x.game).filter((g) => g !== 'mix')).size,
  },
  {
    id: 'combo',
    name: 'Get 5 right in a row',
    goal: 5,
    done: (p) => Math.max(0, ...p.map((x) => x.combo)),
  },
  {
    id: 'clean',
    name: 'Finish a game with no mistakes',
    goal: 1,
    done: (p) => p.filter((x) => x.right === x.total).length,
  },
  {
    id: 'points',
    name: 'Earn 30 points in little games',
    goal: 30,
    done: (p) => p.reduce((s, x) => s + pointsIn(x), 0),
  },
];

/** Three quests a day: always the mix, and two that change. */
export function questsOn(day: Day, played: Played[]) {
  const today = played.filter((p) => p.day === day);
  const [mix, ...rest] = QUESTS as [Quest, ...Quest[]];
  const two = new Rng(seedFrom(`quests ${day}`)).shuffle([...rest]).slice(0, 2);
  return [mix, ...two].map(({ id, name, goal, done }) => ({
    id,
    name,
    goal,
    at: Math.min(goal, done(today)),
  }));
}
export type QuestState = ReturnType<typeof questsOn>[number];
export const allDone = (quests: QuestState[]) => quests.every((q) => q.at >= q.goal);

/** What comes out of the chest, one a day, in this order. */
export const TOYS: [PieceName, string][] = [
  ['coin', 'Lucky coin'],
  ['stack', 'Tidy stack'],
  ['bubble', 'Loud bubble'],
  ['hash', 'Hash block'],
  ['tree', 'Little tree'],
  ['mic', 'Pip\u2019s microphone'],
  ['window', 'Sliding window'],
  ['bolt', 'Quick bolt'],
  ['braces', 'Night braces'],
  ['speaker', 'Big speaker'],
  ['shield', 'Streak shield'],
  ['flame', 'Warm flame'],
  ['star', 'Last star'],
];

/** How many chests someone has opened: the days they finished every quest. */
export const chestsIn = (played: Played[]) =>
  [...new Set(played.map((p) => p.day))].filter((d) => allDone(questsOn(d, played))).length;
