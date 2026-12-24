import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { pack } from 'tar-stream';
import { follow, type Machine, type Program } from './sandbox.ts';

const exec = promisify(execFile);
const LABEL = 'outloud.sandbox=1';
const SECCOMP = fileURLToPath(new URL('../../../sandbox/seccomp.json', import.meta.url));

/** Only what the docker CLI needs to find its daemon. No app settings pass through. */
const dockerEnv = Object.fromEntries(
  ['PATH', 'HOME', 'DOCKER_HOST', 'DOCKER_CONTEXT', 'XDG_RUNTIME_DIR'].flatMap((k) => {
    const v = process.env[k];
    return v ? [[k, v]] : [];
  }),
);
const docker = (...args: string[]) => exec('docker', args, { env: dockerEnv });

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

/** One new container for every program. */
export const inDocker = async (): Promise<Machine> => ({ run, close: async () => {} });

async function run(program: Program) {
  const name = `outloud-${randomUUID()}`;
  const child = spawn('docker', [...flags(name), `outloud-sandbox-${program.language}`], {
    env: dockerEnv,
    stdio: 'pipe',
  });
  const seen = follow(program, () => {
    docker('kill', name).catch(() => child.kill('SIGKILL'));
  });
  try {
    child.stdout.setEncoding('utf8').on('data', seen.stdout);
    child.stderr.setEncoding('utf8').on('data', seen.stderr);
    child.stdin.on('error', () => {}); // The container may exit before reading everything.
    tarOf(program.files).pipe(child.stdin);
    await new Promise<void>((resolve, reject) => {
      child.on('error', reject);
      child.on('close', () => resolve());
    });
    return await seen.result(async () => {
      const state = '{{.State.OOMKilled}} {{.State.ExitCode}}';
      const [oom, code] = (await docker('inspect', '-f', state, name)).stdout.trim().split(' ');
      return { code: Number(code), outOfMemory: oom === 'true' };
    });
  } finally {
    seen.stopWatching();
    await docker('rm', '--force', name).catch(() => {});
  }
}

function tarOf(files: Record<string, string>) {
  const tar = pack();
  for (const [file, text] of Object.entries(files)) tar.entry({ name: file }, text);
  tar.finalize();
  return tar;
}

/** Removes containers left behind by a worker that was killed. */
export async function removeStrays(): Promise<void> {
  const { stdout } = await docker('ps', '-aq', '--filter', `label=${LABEL}`);
  const ids = stdout.split('\n').filter(Boolean);
  if (ids.length) await docker('rm', '--force', ...ids);
}
