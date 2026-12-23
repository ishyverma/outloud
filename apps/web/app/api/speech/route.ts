import { z } from 'zod';
import { TUTOR_MOODS } from '@/lib/moods';
import { HttpError, readBody, route } from '@/lib/server/http';
import { currentLearner } from '@/lib/server/learner';
import { speech, voiceReady } from '@/lib/server/speech';

const Body = z.object({
  text: z.string().trim().min(1).max(600),
  mood: z.enum(TUTOR_MOODS).default('calm'),
});

/** Loads the voice before the first sentence needs it. */
export const GET = route(async () => {
  const ready = await voiceReady().then(
    () => true,
    () => false,
  );
  return Response.json({ ready });
});

export const POST = route(async (req: Request) => {
  const { text, mood } = await readBody(req, Body);
  // Only for people already talking to the tutor, so this isn't a free voice service for everyone.
  if (!(await currentLearner())) throw new HttpError(401, 'Talk to the tutor first.');
  return new Response(await speech(text, mood), {
    headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store' },
  });
});
