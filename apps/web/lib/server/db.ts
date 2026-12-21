import 'server-only';
import { connect, type Db } from '@outloud/db';

const store = globalThis as { outloudDb?: Db };

/** One pool per process, kept across hot reloads. Opened on first use, not at build time. */
export function db(): Db {
  if (!store.outloudDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Set DATABASE_URL. Copy .env.example to .env to start.');
    store.outloudDb = connect(url).db;
  }
  return store.outloudDb;
}
