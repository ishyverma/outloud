export type VerdictStatus =
  | 'accepted'
  | 'wrong-answer'
  | 'runtime-error'
  | 'time-limit'
  | 'memory-limit'
  | 'output-limit'
  | 'compile-error'
  | 'judge-error';

/** One test as shown to the learner. Values are JSON text, shortened if long. */
export interface ShownCase {
  input: string;
  expected: string;
  got?: string;
  printed?: string;
  error?: string;
  ok: boolean;
}

export interface Growth {
  points: { n: number; ms: number }[];
  /** Fitted k in time ≈ n^k. */
  exponent: number;
  target: number;
  asExpected: boolean;
}

export interface Verdict {
  status: VerdictStatus;
  passed: number;
  total: number;
  runtimeMs?: number;
  /** Compiler output, or a plain explanation. */
  message?: string;
  /** For a submission: the smallest test that broke the solution. */
  failing?: ShownCase;
  /** For a run: every sample. */
  cases?: ShownCase[];
  growth?: Growth;
}
