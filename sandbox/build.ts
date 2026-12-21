import { spawnSync } from 'node:child_process';

for (const lang of ['python', 'javascript', 'cpp', 'java']) {
  console.log(`Building the ${lang} sandbox image`);
  const { status } = spawnSync(
    'docker',
    ['build', '-q', '-t', `outloud-sandbox-${lang}`, `${import.meta.dirname}/${lang}`],
    { stdio: 'inherit' },
  );
  if (status !== 0) process.exit(1);
}
