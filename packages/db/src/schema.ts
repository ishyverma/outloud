import type { CompanySlug, Language, Verdict } from '@outloud/problems';
import { sql } from 'drizzle-orm';
import {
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

/** A guest for now. An account will attach to this row, so progress carries over. */
export const learners = pgTable('learners', {
  id: id(),
  createdAt: at('created_at').notNull().defaultNow(),
});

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
