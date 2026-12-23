import 'server-only';
import { account, session, user, verification } from '@outloud/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { headers } from 'next/headers';
import { db } from './db';

/** True when this server has Google credentials. Without them everyone plays as a guest. */
export const googleReady = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

function create() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://127.0.0.1:3100',
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db(), {
      provider: 'pg',
      schema: { user, session, account, verification },
    }),
    socialProviders:
      clientId && clientSecret
        ? { google: { clientId, clientSecret, prompt: 'select_account' } }
        : {},
    // A signed session cookie spares the database a lookup on most pages.
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    telemetry: { enabled: false },
    plugins: [nextCookies()],
  });
}
type Auth = ReturnType<typeof create>;
const store = globalThis as { outloudAuth?: Auth };
/** Made on first use, so building the site needs no database. */
export const auth = (): Auth => {
  store.outloudAuth ??= create();
  return store.outloudAuth;
};

export interface SignedIn {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}
export async function signedIn(): Promise<SignedIn | undefined> {
  if (!googleReady() || !process.env.BETTER_AUTH_SECRET) return;
  const found = await auth()
    .api.getSession({ headers: await headers() })
    .catch(() => null);
  return found?.user ?? undefined;
}
