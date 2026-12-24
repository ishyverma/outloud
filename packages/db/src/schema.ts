import type { CompanySlug, Language, Verdict } from '@outloud/problems';
import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid().primaryKey().defaultRandom();
const at = (name: string) => timestamp(name, { withTimezone: true });

// Accounts, in the shape Better Auth expects. A person signs in with Google.
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (t) => [index('session_userId_idx').on(t.userId)],
);
export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('account_userId_idx').on(t.userId)],
);
export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
);

/** Everyone starts as a guest. Signing in attaches an account, so progress carries over. */
export const learners = pgTable('learners', {
  id: id(),
  createdAt: at('created_at').notNull().defaultNow(),
  userId: text('user_id')
    .unique()
    .references(() => user.id, { onDelete: 'set null' }),
  /** Shown on leaderboards. Guests get a made-up one. */
  name: text('name'),
  /** Days in a row they said they would do. */
  goal: integer(),
});

export type GameMode = 'pattern' | 'code';

/** One rating for each kind of duel. */
export const ratings = pgTable(
  'ratings',
  {
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    mode: text().$type<GameMode>().notNull(),
    rating: integer().notNull().default(1000),
    best: integer().notNull().default(1000),
    games: integer().notNull().default(0),
    wins: integer().notNull().default(0),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.learnerId, t.mode] }), index().on(t.mode, t.rating)],
);

/** The opponent when no person is waiting. Always named as a bot. */
export interface Bot {
  name: string;
  rating: number;
  /** Pattern duels: when each answer lands, in ms from the start, and whether it is right. */
  answers?: { at: number; right: boolean }[];
  /** Code duels: when it would be accepted, or never within the time. */
  solvesAt?: number | null;
}

export const duels = pgTable(
  'duels',
  {
    id: id(),
    mode: text().$type<GameMode>().notNull(),
    status: text().$type<'waiting' | 'live' | 'done'>().notNull().default('live'),
    seed: integer().notNull(),
    problemSlug: text('problem_slug'),
    /** For a friend challenge: the code in the link. */
    invite: text().unique(),
    bot: jsonb().$type<Bot>(),
    createdAt: at('created_at').notNull().defaultNow(),
    startedAt: at('started_at'),
    endsAt: at('ends_at'),
    /** Null with a finished duel means a draw. "bot" when the bot won. */
    winner: text(),
  },
  (t) => [index('duels_live').on(t.endsAt).where(sql`status <> 'done'`)],
);

export const duelPlayers = pgTable(
  'duel_players',
  {
    duelId: uuid('duel_id')
      .notNull()
      .references(() => duels.id, { onDelete: 'cascade' }),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    seat: integer().notNull(),
    ratingBefore: integer('rating_before').notNull(),
    ratingAfter: integer('rating_after'),
    score: integer().notNull().default(0),
    /** When the score last went up, to break ties. */
    scoredAt: at('scored_at'),
  },
  (t) => [primaryKey({ columns: [t.duelId, t.learnerId] }), index().on(t.learnerId, t.duelId)],
);

/** Answers in pattern duels and sprints. The server marks them. */
export const answers = pgTable(
  'answers',
  {
    /** A duel or a sprint. */
    gameId: uuid('game_id').notNull(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    question: integer().notNull(),
    pick: text().notNull(),
    right: boolean().notNull(),
    at: at('at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.learnerId, t.question] })],
);

/** People waiting for an opponent. Matched oldest first. */
export const queue = pgTable(
  'queue',
  {
    learnerId: uuid('learner_id')
      .primaryKey()
      .references(() => learners.id, { onDelete: 'cascade' }),
    mode: text().$type<GameMode>().notNull(),
    rating: integer().notNull(),
    joinedAt: at('joined_at').notNull().defaultNow(),
  },
  (t) => [index().on(t.mode, t.joinedAt)],
);

/** Sixty seconds of naming patterns. */
export const sprints = pgTable(
  'sprints',
  {
    id: id(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    seed: integer().notNull(),
    /** The sprint this one answers, with the same questions. Not ranked, since they can be known. */
    beats: uuid(),
    startedAt: at('started_at').notNull().defaultNow(),
    endsAt: at('ends_at').notNull(),
    score: integer().notNull().default(0),
    misses: integer().notNull().default(0),
    done: boolean().notNull().default(false),
  },
  (t) => [index().on(t.startedAt, t.score), index().on(t.learnerId, t.score)],
);

/** Little games someone finished. Marked in the browser, so they never count for a ranking. */
export const plays = pgTable(
  'plays',
  {
    id: id(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    game: text().notNull(),
    /** The learner's own calendar day. */
    day: text().notNull(),
    right: integer().notNull(),
    total: integer().notNull(),
    combo: integer().notNull(),
    ms: integer().notNull(),
    at: at('at').notNull().defaultNow(),
  },
  (t) => [index().on(t.learnerId, t.day)],
);

/** One problem a day, the same for everyone. Timed from when it is opened. */
export const dailyRuns = pgTable(
  'daily_runs',
  {
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    day: text().notNull(),
    problemSlug: text('problem_slug').notNull(),
    startedAt: at('started_at').notNull().defaultNow(),
    solvedAt: at('solved_at'),
    ms: integer(),
  },
  (t) => [primaryKey({ columns: [t.learnerId, t.day] }), index().on(t.day, t.ms)],
);

export const interviews = pgTable(
  'interviews',
  {
    id: id(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    company: text().$type<CompanySlug>().notNull(),
    problemSlugs: text('problem_slugs').array().notNull(),
    startedAt: at('started_at').notNull().defaultNow(),
    endedAt: at('ended_at'),
    report: jsonb().$type<InterviewReport>(),
  },
  (t) => [index().on(t.learnerId, t.startedAt)],
);

/** Also the judge's queue: a row waits here as `queued` until a worker claims it. */
export const submissions = pgTable(
  'submissions',
  {
    id: id(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    interviewId: uuid('interview_id').references(() => interviews.id, { onDelete: 'cascade' }),
    duelId: uuid('duel_id').references(() => duels.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    language: text().$type<Language>().notNull(),
    kind: text().$type<'run' | 'submit'>().notNull(),
    source: text().notNull(),
    status: text().$type<'queued' | 'running' | 'done'>().notNull().default('queued'),
    attempts: integer().notNull().default(0),
    claimedAt: at('claimed_at'),
    finishedAt: at('finished_at'),
    verdict: jsonb().$type<Verdict>(),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('submissions_waiting').on(t.createdAt).where(sql`status <> 'done'`),
    index('submissions_by_learner').on(t.learnerId, t.createdAt),
  ],
);

export const messages = pgTable(
  'messages',
  {
    id: id(),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    interviewId: uuid('interview_id').references(() => interviews.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    role: text().$type<'learner' | 'tutor'>().notNull(),
    text: text().notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [index().on(t.learnerId, t.problemSlug, t.createdAt)],
);

/** Hints opened, which lower the grade a solve earns for spaced review. */
export const hintsOpened = pgTable(
  'hints_opened',
  {
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    level: integer().notNull(),
    openedAt: at('opened_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.learnerId, t.problemSlug, t.level] })],
);

export const reviews = pgTable(
  'reviews',
  {
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => learners.id, { onDelete: 'cascade' }),
    problemSlug: text('problem_slug').notNull(),
    /** The FSRS card. */
    card: jsonb().$type<Record<string, unknown>>().notNull(),
    due: at('due').notNull(),
    lastSubmissionId: uuid('last_submission_id').notNull(),
  },
  (t) => [primaryKey({ columns: [t.learnerId, t.problemSlug] }), index().on(t.learnerId, t.due)],
);

export interface InterviewReport {
  /** Measured by us, not judged by a model. */
  facts: { minutes: number; solved: number; problems: number; submissions: number };
  summary: string;
  areas: {
    name: string;
    /** 1 to 4. Null when the model gave no evidence that checks out. */
    score: number | null;
    comment: string;
    evidence: string[];
  }[];
  nextSteps: string[];
}
