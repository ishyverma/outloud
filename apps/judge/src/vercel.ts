import { Writable } from 'node:stream';
import { gzipSync } from 'node:zlib';
import { Sandbox } from '@vercel/sandbox';
import { pack } from 'tar-stream';
import { follow, type Machine, type Program } from './sandbox.ts';

export const REGION = 'sin1';
const LIFE_MS = 90_000;

/**
 * One virtual machine on Vercel for each answer, deleted when it is judged.
 * It has its own kernel and no network, and never holds any of our settings.
 */
export async function onVercel(): Promise<Machine> {
  const snapshotId = process.env.SANDBOX_SNAPSHOT;
  if (!snapshotId) throw new Error('Set SANDBOX_SNAPSHOT. Make one with `pnpm sandbox:vercel`.');
  const vm = await Sandbox.create({
    source: { type: 'snapshot', snapshotId },
    region: REGION,
    persistent: false,
    networkPolicy: 'deny-all',
    resources: { vcpus: 1 },
    timeout: LIFE_MS,
  });
  let programs = 0;
  return {
    run: (program) => run(vm, program, `/vercel/sandbox/${programs++}.tgz`),
    close: async () => {
      // It also stops by itself when its time is up.
      await vm.stop().catch(() => {});
    },
  };
}

async function run(vm: Sandbox, program: Program, file: string) {
  await vm.writeFiles([{ path: file, content: await tarOf(program.files) }]);
  const over = new AbortController();
  // The whole machine goes away after a broken limit, so there is nothing to clean up in it.
  const seen = follow(program, () => over.abort());
  const reading = new TextDecoder();
  try {
    const done = await vm
      .runCommand({
        cmd: '/runner/start.sh',
        args: [program.language, file],
        sudo: true,
        signal: over.signal,
        stdout: sink((chunk) => seen.stdout(reading.decode(chunk, { stream: true }))),
        stderr: sink((chunk) => seen.stderr(chunk.toString())),
      })
      .catch((e) => {
        if (!over.signal.aborted) throw e;
      });
    return await seen.result(async () => ({ code: done?.exitCode ?? 1, outOfMemory: false }));
  } finally {
    seen.stopWatching();
  }
}

const sink = (take: (chunk: Buffer) => void) =>
  new Writable({
    write(chunk, _, next) {
      take(Buffer.from(chunk));
      next();
    },
  });

async function tarOf(files: Record<string, string>) {
  const tar = pack();
  for (const [name, text] of Object.entries(files)) tar.entry({ name }, text);
  tar.finalize();
  const parts: Buffer[] = [];
  for await (const part of tar) parts.push(part as Buffer);
  // The tests are mostly digits, so this makes the trip about three times shorter.
  return gzipSync(Buffer.concat(parts), { level: 4 });
}
