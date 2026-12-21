import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { Language } from '@outloud/problems';
import { pack } from 'tar-stream';

const exec = promisify(execFile);
const LABEL = 'outloud.sandbox=1';
const MAX_OUTPUT = 24 * 1024 * 1024;
const SECCOMP = fileURLToPath(new URL('../../../sandbox/seccomp.json', import.meta.url));
const COMPILE_MS = 25_000;

/** Only what the docker CLI needs to find its daemon. No app settings pass through. */
const dockerEnv = Object.fromEntries(
  ['PATH', 'HOME', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'XDG_RUNTIME_DIR'].flatMap((k) => {
    const v = process.env[k];
    return v ? [[k, v]] : [];
  }),
);
const docker = (...args: string[]) => exec('docker', args, { env: dockerEnv });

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

function flags(name: string): string[] {
  const runtime = process.env.SANDBOX_RUNTIME;
  return [
    ...['run', '--interactive', '--name', name, '--label', LABEL, '--pull', 'never'],
    ...(runtime ? ['--runtime', runtime] : []),
    // Nowhere to send anything, and nothing on the network to attack.
    ...['--network', 'none'],
    // The only writable place is a small in-memory folder that dies with the container.
    '--read-only',
    ...['--tmpfs', '/work:rw,exec,nosuid,nodev,size=64m,uid=65534,gid=65534,mode=0700'],
    // An ordinary user with no kernel privileges and no way to gain any.
    ...['--user', '65534:65534', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges'],
    // Stated outright, because some Docker installs apply no filter by default.
    ...['--security-opt', `seccomp=${SECCOMP}`],
    ...['--ipc', 'none', '--cgroupns', 'private', '--hostname', 'sandbox', '--log-driver', 'none'],
    // Fork bombs, memory hogs and disk fillers hit a wall inside their own container.
    ...['--memory', '512m', '--memory-swap', '512m', '--cpus', '1', '--pids-limit', '64'],
    ...['--ulimit', 'nofile=256', '--ulimit', 'core=0', '--ulimit', 'fsize=50331648'],
    ...['--ulimit', 'stack=134217728'],
  ];
}

export async function runInSandbox(opts: {
  language: Language;
  files: Record<string, string>;
  count: number;
  /** Starts when the program is ready to run, so compiling isn't charged to the learner. */
  runMs: number;
}): Promise<SandboxResult> {
  const name = `outloud-${randomUUID()}`;
  const child = spawn('docker', [...flags(name), `outloud-sandbox-${opts.language}`], {
    env: dockerEnv,
    stdio: 'pipe',
  });
  try {
    const seen = await collect(child, name, opts);
    if (seen.end) return { results: seen.results, end: seen.end, message: seen.message };
    if (seen.results.length === opts.count) return { results: seen.results, end: 'finished' };
    if (seen.results.at(-1)?.error !== undefined) return { results: seen.results, end: 'crash' };

    const { stdout } = await docker(
      'inspect',
      '-f',
      '{{.State.OOMKilled}} {{.State.ExitCode}}',
      name,
    );
    const [oom, code] = stdout.trim().split(' ');
    if (!seen.started && code === '125')
      throw new Error(`Container failed to start: ${seen.stderr}`);
    if (oom === 'true' || code === '137') return { results: seen.results, end: 'memory' };
    return { results: seen.results, end: 'crash', message: crashText(Number(code), seen.stderr) };
  } finally {
    await docker('rm', '--force', name).catch(() => {});
  }
}

function crashText(code: number, stderr: string): string {
  if (code === 139)
    return 'Segmentation fault. Check for an index out of range, a null pointer or endless recursion.';
  if (code === 136) return 'Arithmetic error, most often a division by zero.';
  return stderr.trim().slice(-1500) || `The program exited early with code ${code}.`;
}

interface Collected {
  results: CaseResult[];
  started: boolean;
  stderr: string;
  end?: SandboxResult['end'];
  message?: string;
}

function collect(
  child: ChildProcess,
  name: string,
  { files, count, runMs }: { files: Record<string, string>; count: number; runMs: number },
): Promise<Collected> {
  return new Promise((resolve, reject) => {
    const got: Collected = { results: [], started: false, stderr: '' };
    let buffered = '';
    let size = 0;

    const stop = (end: SandboxResult['end'], message?: string) => {
      if (got.end) return;
      Object.assign(got, { end, message });
      docker('kill', name).catch(() => child.kill('SIGKILL'));
    };
    let timer = setTimeout(() => stop('compile-error', 'Compiling took too long.'), COMPILE_MS);

    const onLine = (line: string) => {
      if (got.end) return;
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
        Object.assign(got, { end: 'compile-error', message: text.slice(0, 3000) });
      } else if (m.phase === 'ready' && !got.started) {
        got.started = true;
        clearTimeout(timer);
        timer = setTimeout(() => stop('timeout'), runMs);
      } else if (m.i === got.results.length && got.results.length < count) {
        got.results.push({
          value: m.v,
          error: typeof m.err === 'string' ? m.err.slice(0, 2000) : undefined,
          ms: typeof m.ms === 'number' && m.ms >= 0 ? m.ms : 0,
          printed: typeof m.out === 'string' ? m.out.slice(0, 2000) : '',
        });
      }
    };

    child.stdout?.setEncoding('utf8').on('data', (chunk: string) => {
      size += chunk.length;
      if (size > MAX_OUTPUT) return stop('output-limit');
      buffered += chunk;
      const lines = buffered.split('\n');
      buffered = lines.pop() ?? '';
      for (const line of lines) onLine(line);
    });
    child.stderr?.setEncoding('utf8').on('data', (chunk: string) => {
      size += chunk.length;
      if (size > MAX_OUTPUT) stop('output-limit');
      else if (got.stderr.length < 8000) got.stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', () => {
      clearTimeout(timer);
      resolve(got);
    });

    const tar = pack();
    for (const [file, text] of Object.entries(files)) tar.entry({ name: file }, text);
    tar.finalize();
    if (child.stdin) {
      child.stdin.on('error', () => {}); // The container may exit before reading everything.
      tar.pipe(child.stdin);
    }
  });
}

/** Removes containers left behind by a worker that was killed. */
export async function removeStrays(): Promise<void> {
  const { stdout } = await docker('ps', '-aq', '--filter', `label=${LABEL}`);
  const ids = stdout.split('\n').filter(Boolean);
  if (ids.length) await docker('rm', '--force', ...ids);
}
