import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.ts';

export { and, asc, count, desc, eq, gt, inArray, isNull, lte, ne, sql } from 'drizzle-orm';
export * from './schema.ts';

export function connect(url: string, max = 10) {
  // Vercel pauses servers between visits, and a paused one can't tell its connections died.
  const idle_timeout = process.env.VERCEL ? 20 : 0;
  const client = postgres(url, { max, idle_timeout, onnotice: () => {} });
  return { client, db: drizzle(client, { schema }) };
}
export type Db = ReturnType<typeof connect>['db'];
