import type { Language } from '@outloud/problems';

const MAX_OUTPUT = 24 * 1024 * 1024;
const COMPILE_MS = 25_000;
const BONUS_MS = 6000;

export interface CaseResult {
  value?: unknown;
  error?: string;
  ms: number;
  printed: string;
}
export interface SandboxResult {
  results: CaseResult[];
  end: 'finished' | 'compile-error' | 'timeout' | 'memory' | 'crash' | 'output-limit';
  message?: string;
}
export interface Program {
  language: Language;
  files: Record<string, string>;
  count: number;
  /** Cases after this many are a bonus. They get a little time of their own. */
  needed: number;
  /** Starts when the program is ready to run, so compiling isn't charged to the learner. */
  runMs: number;
}
/** Somewhere to run one learner's programs. Never shared between learners. */
export interface Machine {
  run(program: Program): Promise<SandboxResult>;
  close(): Promise<void>;
}

/**
 * Follows a running program through the lines it prints, and calls `kill` once
 * it breaks a limit. How the program was started doesn't matter here.
 */
export function follow({ count, needed, runMs }: Program, kill: () => void) {
  const results: CaseResult[] = [];
  let started = false;
  let stderr = '';
  let end: SandboxResult['end'] | undefined;
  let message: string | undefined;
  let buffered = '';
  let size = 0;

  const stop = (why: SandboxResult['end'], text?: string) => {
    if (end) return;
    end = why;
    message = text;
    kill();
  };
  let timer = setTimeout(() => stop('compile-error', 'Compiling took too long.'), COMPILE_MS);

  const onLine = (line: string) => {
    if (end) return;
    // Every line here may be forged by the learner's code. The worst a forged
    // line can do is give a wrong answer, because the right ones stay on this side.
    let m: Record<string, unknown>;
    try {
      m = JSON.parse(line);
    } catch {
      return;
    }
    if (typeof m !== 'object' || m === null) return;
    if (m.phase === 'compile-error') {
      const text =
        typeof m.hex === 'string' ? Buffer.from(m.hex, 'hex').toString() : String(m.text);
      end = 'compile-error';
      message = text.slice(0, 3000);
    } else if (m.phase === 'ready' && !started) {
      started = true;
      clearTimeout(timer);
      timer = setTimeout(() => stop('timeout'), runMs);
    } else if (m.i === results.length && results.length < count) {
      results.push({
        value: m.v,
        error: typeof m.err === 'string' ? m.err.slice(0, 2000) : undefined,
        ms: typeof m.ms === 'number' && m.ms >= 0 ? m.ms : 0,
        printed: typeof m.out === 'string' ? m.out.slice(0, 2000) : '',
      });
      if (results.length === needed && count > needed) {
        clearTimeout(timer);
        timer = setTimeout(() => stop('timeout'), BONUS_MS);
      }
    }
  };

  return {
    stdout(chunk: string) {
      if (end) return;
      size += chunk.length;
      if (size > MAX_OUTPUT) return stop('output-limit');
      buffered += chunk;
      const lines = buffered.split('\n');
      buffered = lines.pop() ?? '';
      for (const line of lines) onLine(line);
    },
    stderr(chunk: string) {
      if (end) return;
      size += chunk.length;
      if (size > MAX_OUTPUT) stop('output-limit');
      else if (stderr.length < 8000) stderr += chunk;
    },
    stopWatching: () => clearTimeout(timer),
    /** What happened. `exit` is asked for only when the program ended by itself, too early. */
    async result(
      exit: () => Promise<{ code: number; outOfMemory: boolean }>,
    ): Promise<SandboxResult> {
      if (end) return { results, end, message };
      if (results.length === count) return { results, end: 'finished' };
      if (results.at(-1)?.error !== undefined) return { results, end: 'crash' };
      const { code, outOfMemory } = await exit();
      if (!started && code === 125) throw new Error(`The sandbox failed to start: ${stderr}`);
      if (outOfMemory || code === 137) return { results, end: 'memory' };
      return { results, end: 'crash', message: crashText(code, stderr) };
    },
  };
}

function crashText(code: number, stderr: string): string {
  if (code === 139)
    return 'Segmentation fault. Check for an index out of range, a null pointer or endless recursion.';
  if (code === 136) return 'Arithmetic error, most often a division by zero.';
  return stderr.trim().slice(-1500) || `The program exited early with code ${code}.`;
}
