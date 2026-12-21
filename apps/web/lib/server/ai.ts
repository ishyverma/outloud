import 'server-only';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { HttpError } from './http';

export interface Turn {
  role: 'user' | 'assistant';
  content: string;
}
export interface Ask {
  system: string;
  turns: Turn[];
  signal: AbortSignal;
}
type Provider = (ask: Ask) => AsyncGenerator<string>;

const MAX_AT_ONCE = Number(process.env.AI_CONCURRENCY ?? 2);
let active = 0;

/**
 * Runs the owner's own Claude Code, signed in with their own plan.
 *
 * Anthropic's terms allow that for the account holder and forbid passing other
 * people's requests through it, so this provider answers this machine only.
 * A public site needs AI_PROVIDER=openai or an API key.
 */
async function* claudeCode({ system, turns, signal }: Ask): AsyncGenerator<string> {
  const child = spawn(
    'claude',
    [
      ...['--print', '--output-format', 'stream-json', '--verbose', '--include-partial-messages'],
      ...['--model', process.env.AI_MODEL || 'claude-opus-5-5', '--effort', 'low'],
      // No tools, settings, plugins or saved sessions. It can only write text back,
      // whatever the learner's code or messages ask it to do.
      ...[
        '--tools',
        '',
        '--strict-mcp-config',
        '--setting-sources',
        '',
        '--disable-slash-commands',
      ],
      ...['--no-session-persistence', '--system-prompt', system],
    ],
    {
      cwd: tmpdir(),
      // Our database address and keys are left out on purpose.
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        USER: process.env.USER,
        NODE_ENV: process.env.NODE_ENV,
      },
      signal,
      stdio: ['pipe', 'pipe', 'pipe'],
    },
  );
  let failure: string | undefined;
  child.on('error', (e: NodeJS.ErrnoException) => {
    failure =
      e.code === 'ENOENT'
        ? 'Claude Code is not installed. Install it, then run `claude` to sign in.'
        : e.message;
  });
  child.stdin.on('error', () => {});
  child.stderr.resume();
  child.stdin.end(
    turns.map((t) => `<${t.role}>\n${t.content}\n</${t.role}>`).join('\n\n') +
      '\n\nWrite only the next assistant message, without tags.',
  );
  try {
    for await (const line of createInterface({ input: child.stdout })) {
      const m = JSON.parse(line);
      const delta = m.type === 'stream_event' && m.event?.delta;
      if (delta?.type === 'text_delta') yield delta.text;
      if (m.type === 'result' && m.is_error)
        failure = String(m.result ?? 'Claude could not answer.');
    }
  } finally {
    child.kill();
  }
  if (failure && !signal.aborted) throw new HttpError(502, failure);
}

/** Any server with an OpenAI-style chat endpoint, such as Ollama, vLLM or Groq. */
async function* openAiStyle({ system, turns, signal }: Ask): AsyncGenerator<string> {
  const base = process.env.AI_BASE_URL ?? 'http://127.0.0.1:11434/v1';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      ...(process.env.AI_API_KEY ? { authorization: `Bearer ${process.env.AI_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      stream: true,
      messages: [{ role: 'system', content: system }, ...turns],
    }),
  }).catch(() => undefined);
  if (!res?.ok || !res.body) {
    throw new HttpError(
      502,
      `The AI server did not answer${res ? ` (status ${res.status})` : ''}.`,
    );
  }
  let buffered = '';
  for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
    buffered += chunk;
    const lines = buffered.split('\n');
    buffered = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.startsWith('data: ') || line.includes('[DONE]')) continue;
      const text = JSON.parse(line.slice(6)).choices?.[0]?.delta?.content;
      if (text) yield text;
    }
  }
}

const isLoopback = (host: string | null) =>
  /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? '');

function pick(req: Request): Provider {
  switch (process.env.AI_PROVIDER) {
    case 'claude-code':
      if (
        !isLoopback(req.headers.get('host')) ||
        !isLoopback(req.headers.get('x-forwarded-host') ?? 'localhost')
      ) {
        throw new HttpError(403, 'This AI provider only works on the machine it runs on.');
      }
      return claudeCode;
    case 'openai':
      return openAiStyle;
    default:
      throw new HttpError(503, 'The AI tutor is off. Written hints and the judge still work.');
  }
}

export async function* ask(req: Request, a: Omit<Ask, 'signal'>): AsyncGenerator<string> {
  const provider = pick(req);
  if (active >= MAX_AT_ONCE)
    throw new HttpError(429, 'The tutor is with someone else. Try again shortly.');
  active++;
  try {
    yield* provider({ ...a, signal: AbortSignal.any([req.signal, AbortSignal.timeout(120_000)]) });
  } finally {
    active--;
  }
}

export async function askForText(req: Request, a: Omit<Ask, 'signal'>): Promise<string> {
  let text = '';
  for await (const part of ask(req, a)) text += part;
  return text;
}
