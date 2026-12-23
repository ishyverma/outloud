import { z } from 'zod';

const Value = z
  .union([z.string(), z.number(), z.boolean()])
  .transform((v) => String(v).slice(0, 14));
const Step = z.object({
  cells: z.array(Value).max(12).default([]),
  marks: z.record(z.string().max(12), z.number().int()).default({}),
  on: z.array(z.number().int()).default([]),
  map: z.record(z.string().max(14), Value).default({}),
  stack: z.array(Value).max(10).default([]),
  note: z.string().max(160).default(''),
});
const Drawing = z.object({
  title: z.string().max(80).default(''),
  steps: z.array(Step).min(1).max(12),
});
export type Drawing = z.infer<typeof Drawing>;

/** A picture from the tutor, or nothing if it isn't finished or doesn't make sense. */
export function readDrawing(text: string): Drawing | undefined {
  try {
    const out = Drawing.safeParse(JSON.parse(text));
    return out.success ? out.data : undefined;
  } catch {
    return undefined;
  }
}
