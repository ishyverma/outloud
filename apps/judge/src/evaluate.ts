import {
  fullTests,
  getProblem,
  growthInputs,
  isCorrect,
  type Language,
  type Problem,
  type ShownCase,
  sampleTests,
  type TestCase,
  type Verdict,
} from '@outloud/problems';
import { fitGrowth } from './growth.ts';
import { buildFiles } from './payload.ts';
import type { CaseResult, Machine } from './sandbox.ts';

const RUN_MS: Record<Language, number> = {
  cpp: 3000,
  java: 6000,
  javascript: 6000,
  python: 12_000,
};

const cache = new Map<string, TestCase[]>();
function testsFor(p: Problem): TestCase[] {
  let tests = cache.get(p.slug);
  if (!tests) {
    tests = fullTests(p);
    cache.set(p.slug, tests);
  }
  return tests;
}

const clip = (v: unknown) => {
  const s = JSON.stringify(v) ?? 'nothing';
  return s.length > 400 ? `${s.slice(0, 400)}… (${s.length.toLocaleString('en')} characters)` : s;
};
const describeInput = (p: Problem, input: unknown[]) =>
  p.signature.params.map((param, i) => `${param.name} = ${clip(input[i])}`).join('\n');

function show(p: Problem, t: TestCase, r: CaseResult | undefined, ok: boolean): ShownCase {
  return {
    input: describeInput(p, t.input),
    expected: clip(t.expected),
    got: r && r.error === undefined ? clip(r.value) : undefined,
    printed: r?.printed || undefined,
    error: r?.error,
    ok,
  };
}

export interface Work {
  problemSlug: string;
  language: Language;
  source: string;
  kind: 'run' | 'submit';
}

/** Judges one answer on a machine opened for it alone. */
export async function evaluate(job: Work, machine: Machine): Promise<Verdict> {
  const p = getProblem(job.problemSlug);
  if (!p) throw new Error(`Unknown problem ${job.problemSlug}`);
  const tests = job.kind === 'run' ? sampleTests(p) : testsFor(p);
  const run = await machine.run({
    language: job.language,
    files: buildFiles(
      job.language,
      p.signature,
      job.source,
      tests.map((t) => t.input),
    ),
    count: tests.length,
    runMs: RUN_MS[job.language],
  });
  if (run.end === 'compile-error') {
    return { status: 'compile-error', passed: 0, total: tests.length, message: run.message };
  }

  const right = run.results.map(
    (r, i) =>
      r.error === undefined &&
      isCorrect(p, tests[i]?.input as unknown[], r.value, tests[i]?.expected),
  );
  const firstWrong = right.indexOf(false);
  const broke = firstWrong >= 0 ? firstWrong : run.results.length;
  const verdict: Verdict = {
    status: 'accepted',
    passed: right.filter(Boolean).length,
    total: tests.length,
    runtimeMs: Math.round(run.results.reduce((s, r) => s + r.ms, 0) * 10) / 10,
  };
  if (job.kind === 'run') {
    verdict.cases = run.results.map((r, i) =>
      show(p, tests[i] as TestCase, r, right[i] as boolean),
    );
  }

  const test = tests[broke];
  if (test) {
    const r = run.results[broke];
    if (r && r.error === undefined) verdict.status = 'wrong-answer';
    else if (r || run.end === 'crash') verdict.status = 'runtime-error';
    else if (run.end === 'timeout') verdict.status = 'time-limit';
    else if (run.end === 'memory') verdict.status = 'memory-limit';
    else verdict.status = 'output-limit';
    verdict.message = run.message;
    verdict.failing = show(p, test, r, false);
    return verdict;
  }

  if (job.kind === 'submit') {
    // A bonus measurement. It must never turn an accepted answer into a failure.
    verdict.growth = await measureGrowth(p, job, machine).catch(() => undefined);
  }
  return verdict;
}

async function measureGrowth(p: Problem, { language, source }: Work, machine: Machine) {
  const inputs = growthInputs(p);
  // The first input runs once more up front so JIT warm-up isn't measured as growth.
  const padded = [inputs[0], ...inputs].flatMap((x) => (x ? [x] : []));
  const run = await machine.run({
    language,
    files: buildFiles(
      language,
      p.signature,
      source,
      padded.map((x) => x.input),
    ),
    count: padded.length,
    runMs: 6000,
  });
  return fitGrowth(
    run.results.slice(1).map((r, i) => ({ n: inputs[i]?.n ?? 0, ms: r.ms })),
    p.targetGrowth,
  );
}
