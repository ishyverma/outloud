import type { CompanySlug } from './types.ts';

export interface CompanyTrack {
  slug: CompanySlug;
  name: string;
  /** What the mock interview does. This describes our simulation, not a promise about the company. */
  format: string;
  minutes: number;
  problems: number;
  /** When false, the Run and Submit buttons are locked until the interview ends. */
  canRun: boolean;
  style: string;
}

export const COMPANIES: Record<CompanySlug, CompanyTrack> = {
  amazon: {
    slug: 'amazon',
    name: 'Amazon',
    format: 'One coding problem, with a question about a past project that probes ownership.',
    minutes: 45,
    problems: 1,
    canRun: true,
    style:
      'Open with one short behavioural question about a time the candidate owned a problem end to end, and ask one follow-up for specifics. Then move to coding. Care about working, readable code, edge cases and trade-offs a customer would notice.',
  },
  google: {
    slug: 'google',
    name: 'Google',
    format: 'One problem in a plain editor. You trace the code yourself because it cannot be run.',
    minutes: 45,
    problems: 1,
    canRun: false,
    style:
      'Expect clarifying questions before any code. Push on why the approach is correct and on its complexity. Once it is solved, change one constraint and ask how the solution adapts. The code cannot be run, so ask the candidate to trace an example by hand.',
  },
  meta: {
    slug: 'meta',
    name: 'Meta',
    format: 'Two problems at a quick pace, without running the code.',
    minutes: 40,
    problems: 2,
    canRun: false,
    style:
      'Keep the pace high. There are two problems, so steer the candidate to the best approach quickly and move on. Ask for a spoken dry run on a small example, since the code cannot be run.',
  },
  microsoft: {
    slug: 'microsoft',
    name: 'Microsoft',
    format: 'One problem as a conversation, with questions on testing and design choices.',
    minutes: 45,
    problems: 1,
    canRun: true,
    style:
      'Be collaborative. Ask how the candidate would test the function, which inputs worry them, and how the code would change if a teammate had to maintain it.',
  },
};
