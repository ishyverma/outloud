import 'server-only';
import { judgeNext } from '@outloud/judge/queue';
import { onVercel } from '@outloud/judge/vercel';
import { after } from 'next/server';
import { db } from './db';

const WORK_MS = 60_000;

/**
 * On Vercel no worker is always running, so the request that adds an answer also
 * judges it, after replying. Elsewhere `apps/judge` does this and nothing happens here.
 */
export function judgeSoon() {
  if (!process.env.SANDBOX_SNAPSHOT) return;
  after(async () => {
    const start = Date.now();
    while (Date.now() - start < WORK_MS && (await judgeNext(db().$client, onVercel)));
  });
}

/** Someone is waiting for an answer nobody picked up, because the request judging it died. */
export const stuck = (row: { status: string; createdAt: Date; claimedAt: Date | null }) =>
  row.status === 'queued'
    ? Date.now() - row.createdAt.getTime() > 15_000
    : row.status === 'running' && Date.now() - (row.claimedAt?.getTime() ?? 0) > 125_000;
