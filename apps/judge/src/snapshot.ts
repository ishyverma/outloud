// Prepares the machine that `vercel.ts` copies for every answer, and prints its ID.
// Run it again after changing anything in /sandbox, then update SANDBOX_SNAPSHOT.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Sandbox } from '@vercel/sandbox';
import { REGION } from './vercel.ts';

const here = join(import.meta.dirname, '../../../sandbox');
const files = ['python', 'javascript', 'cpp', 'java', 'vm'].flatMap((dir) =>
  readdirSync(join(here, dir))
    .filter((name) => name !== 'Dockerfile')
    .map((name) => ({
      path: `/vercel/sandbox/runner/${dir}/${name}`,
      content: readFileSync(join(here, dir, name)),
    })),
);

const vm = await Sandbox.create({ region: REGION, resources: { vcpus: 4 }, timeout: 15 * 60_000 });
const root = async (script: string) => {
  const done = await vm.runCommand({ cmd: 'bash', args: ['-euc', script], sudo: true });
  if (done.exitCode !== 0) throw new Error(`${await done.stdout()}\n${await done.stderr()}`);
};
console.error('Installing compilers');
await root(`export DEBIAN_FRONTEND=noninteractive
  apt-get update -q && apt-get install -yq --no-install-recommends g++ openjdk-21-jdk-headless bubblewrap
  rm -rf /var/lib/apt/lists/*`);
console.error('Compiling the runners');
await vm.writeFiles(files);
await root(`rm -rf /build && mv /vercel/sandbox/runner /build && chown -R root:root /build
  chmod -R a+rX /build
  # The header has to be compiled at the path it is used from.
  mv /build/cpp /runner && g++ -std=c++20 -O2 -w -x c++-header /runner/harness.hpp -o /runner/harness.hpp.gch
  mv /runner /build/cpp
  mkdir /build/java/classes && javac -d /build/java/classes /build/java/*.java
  mv /build/vm/start.sh /build/start.sh && chmod 755 /build/start.sh && rm -r /build/vm
  mv /build /runner`);
const snapshot = await vm.snapshot({ expiration: 0 });
console.log(snapshot.snapshotId);
