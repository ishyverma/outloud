import { redirect } from 'next/navigation';
import { z } from 'zod';
import { acceptInvite } from '@/lib/server/games';
import { HttpError } from '@/lib/server/http';
import { ensureLearner } from '@/lib/server/learner';

export const dynamic = 'force-dynamic';

/** A friend's challenge link. Opening it joins the duel and starts the countdown. */
export async function GET(_: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = z
    .string()
    .regex(/^[a-z0-9]{6}$/)
    .safeParse((await ctx.params).code);
  let to = '/play?invite=gone';
  if (code.success) {
    try {
      to = `/duel/${await acceptInvite(code.data, await ensureLearner())}`;
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
    }
  }
  redirect(to);
}
