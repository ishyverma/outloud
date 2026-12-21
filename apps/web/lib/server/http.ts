import 'server-only';
import type { z } from 'zod';

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const MAX_BODY = 200_000;

/** Another site can't send these: the origin has to match and the body has to be JSON. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host || new URL(origin).host !== host) throw new HttpError(403, 'Wrong origin.');
}

export async function readBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  assertSameOrigin(req);
  if (!req.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'Send JSON.');
  }
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY)
    throw new HttpError(413, 'Too large.');
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'Too large.');
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'That is not valid JSON.');
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new HttpError(400, 'Some of the fields are missing or invalid.');
  return parsed.data;
}

/** Turns expected errors into short messages and hides the rest. */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: 'Something broke on our side. Try again.' }, { status: 500 });
    }
  };
}
