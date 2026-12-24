import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { connect } from './index.ts';

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const judgePassword = process.env.JUDGE_DB_PASSWORD;
if (!url) throw new Error('Set DATABASE_URL. Copy .env.example to .env to start.');

const { client, db } = connect(url, 1);
await migrate(db, { migrationsFolder: `${import.meta.dirname}/../migrations` });

// The judge sits next to untrusted code, so its login can read the queue and
// write verdicts. It can't read conversations, interviews or progress.
// Without a password there is no separate judge, as on Vercel.
if (judgePassword) {
  await client.begin(async (tx) => {
    const [role] = await tx`select 1 from pg_roles where rolname = 'outloud_judge'`;
    if (!role) await tx`create role outloud_judge login`;
    const [q] = await tx`select quote_literal(${judgePassword}::text) as pw`;
    await tx.unsafe(`alter role outloud_judge password ${q?.pw}`);
    await tx`revoke all on all tables in schema public from outloud_judge`;
    await tx`grant usage on schema public to outloud_judge`;
    await tx`grant select (id, problem_slug, language, kind, source, status, attempts, claimed_at, created_at) on submissions to outloud_judge`;
    await tx`grant update (status, attempts, claimed_at, finished_at, verdict) on submissions to outloud_judge`;
  });
}
await client.end();
console.log('Database is up to date.');
