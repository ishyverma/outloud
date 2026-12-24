// Fills an empty database with a learner and some rivals, for clips.mjs to film.
//   DATABASE_URL=postgres://.../outloud_film node apps/web/film/launch/seed.mjs
// It deletes every learner first, so it only accepts a database whose name ends in _film.
import { PATTERNS, PROBLEMS } from '../../../../packages/problems/src/index.ts';

export const ME = '11111111-1111-4111-8111-111111111111';
if (process.argv[1] === import.meta.filename) await fill(process.env.DATABASE_URL ?? '');

async function fill(url) {
  if (!new URL(url).pathname.endsWith('_film'))
    throw new Error('This is only for a database named *_film.');
  const { default: postgres } = await import('postgres');
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql`truncate learners cascade`;
  const names = [
    'Aarav',
    'Diya',
    'Kabir',
    'Meera',
    'Rohan',
    'Ananya',
    'Ishaan',
    'Zoya',
    'Arjun',
    'Tara',
    'Vivaan',
    'Nisha',
    'Dev',
    'Leela',
    'Omar',
    'Priya',
  ];
  const add = async (name, id) =>
    (await sql`insert into learners ${id ? sql({ id, name }) : sql({ name })} returning id`)[0].id;
  const me = await add('Sam', ME);
  await sql`insert into ratings (learner_id,mode,rating,best,games,wins) values (${me},'pattern',1412,1412,38,24)`;
  for (const [i, n] of names.entries()) {
    const id = await add(n);
    const r = 1655 - i * 41;
    await sql`insert into ratings (learner_id,mode,rating,best,games,wins) values (${id},'pattern',${r},${r},${60 - i},${40 - i})`;
  }
  const now = Date.now();
  const day = 864e5;
  const iso = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(t);
  const units = [...PATTERNS];
  const solved = units
    .slice(0, 1)
    .flatMap((u) => PROBLEMS.filter((p) => p.pattern === u))
    .concat(PROBLEMS.filter((p) => p.pattern === units[1]).slice(0, 5));
  let k = 0;
  for (const p of solved) {
    const at = new Date(now - (1 + (k++ % 6)) * day);
    const [sub] =
      await sql`insert into submissions (learner_id,problem_slug,language,kind,source,status,verdict,created_at,finished_at) values (${me},${p.slug},'python','submit','x','done',${sql.json({ status: 'accepted', passed: 40, total: 40 })},${at},${at}) returning id`;
    await sql`insert into reviews (learner_id,problem_slug,card,due,last_submission_id) values (${me},${p.slug},${sql.json({ due: new Date(now + 9 * day), stability: 9, difficulty: 4, elapsed_days: 0, scheduled_days: 9, reps: 1, lapses: 0, learning_steps: 0, state: 2, last_review: at })},${new Date(now + 9 * day)},${sub.id})`;
  }
  for (let d = 1; d < 7; d++) {
    const at = new Date(now - d * day);
    await sql`insert into plays (learner_id,game,day,"right",total,combo,ms,at) values (${me},'mix',${iso(at)},7,7,7,61000,${at})`;
  }
  await sql.end();
}
