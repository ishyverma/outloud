// Fails if a hint, an approach or a server setting reached the browser bundle.
// Run after `pnpm build`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PROBLEMS } from '../packages/problems/src/index.ts';

const root = join(import.meta.dirname, '../apps/web/.next/static');
const secrets = [
  ...PROBLEMS.flatMap((p) => p.hints),
  ...PROBLEMS.map((p) => p.approach.slice(0, 50)),
  'DATABASE_URL',
  'AI_API_KEY',
];
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) =>
  f.endsWith('.js'),
);
if (!files.length) throw new Error('No browser files found. Run `pnpm build` first.');
for (const file of files) {
  const text = readFileSync(join(root, file), 'utf8');
  const leak = secrets.find((s) => text.includes(s));
  if (leak) throw new Error(`${file} contains "${leak.slice(0, 60)}"`);
}
console.log(`Checked ${files.length} browser files. No answers or settings leaked.`);
