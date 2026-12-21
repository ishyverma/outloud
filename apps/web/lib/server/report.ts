import type { InterviewReport } from '@outloud/db';
import { z } from 'zod';

const Raw = z.object({
  summary: z.string().max(1500),
  areas: z
    .array(
      z.object({
        name: z.string().max(80),
        score: z.number().int().min(1).max(4),
        comment: z.string().max(1500),
        evidence: z.array(z.string().max(400)).max(6),
      }),
    )
    .max(8),
  nextSteps: z.array(z.string().max(400)).max(5),
});

const squash = (s: string) =>
  s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

/**
 * Keeps only quotes that really appear in what the candidate said or wrote. An
 * area scored above 1 with no surviving quote loses its score, because a number
 * nobody can back up is worse than none.
 */
export function checkReport(
  text: string,
  candidateSaid: string,
  facts: InterviewReport['facts'],
): InterviewReport {
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  const raw = Raw.parse(JSON.parse(json));
  const said = squash(candidateSaid);
  return {
    facts,
    summary: raw.summary,
    nextSteps: raw.nextSteps,
    areas: raw.areas.map((a) => {
      const evidence = a.evidence.filter((q) => squash(q).length >= 4 && said.includes(squash(q)));
      return { ...a, evidence, score: evidence.length || a.score === 1 ? a.score : null };
    }),
  };
}
