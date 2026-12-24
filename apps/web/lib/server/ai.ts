import 'server-only';
import { type ChildProcessByStdio, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';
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
 * Starts the owner's own Claude Code, signed in with their own plan.
 *
 * Anthropic's terms allow that for the account holder and forbid passing other
 * people's requests through it, so this provider answers this machine only.
 * A public site needs AI_PROVIDER=openai or an API key.
 */
function startClaude(system: string): Ready {
  const child = spawn(
    'claude',
    [
      ...['--print', '--input-format', 'stream-json', '--output-format', 'stream-json'],
      ...['--verbose', '--include-partial-messages'],
      ...['--model', process.env.AI_MODEL || 'claude-opus-5-6', '--effort', 'low'],
      // No tools, settings, plugins or saved sessions. It can only write text back,
      // whatever the learner's code or messages ask it to do.
      ...['--tools', '', '--strict-mcp-config', '--setting-sources', ''],
      ...['--disable-slash-commands', '--no-session-persistence', '--system-prompt', system],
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
      stdio: ['pipe', 'pipe', 'pipe'],
    },
  );
  const ready: Ready = { system, child };
  child.on('error', (e: NodeJS.ErrnoException) => {
    ready.failure =
      e.code === 'ENOENT'
        ? 'Claude Code is not installed. Install it, then run `claude` to sign in.'
        : e.message;
  });
  child.on('exit', () => {
    if (shared.outloudReady === ready) shared.outloudReady = undefined;
  });
  child.stdin.on('error', () => {});
  child.stderr.resume();
  return ready;
}

interface Ready {
  system: string;
  child: ChildProcessByStdio<Writable, Readable, Readable>;
  failure?: string;
  timer?: NodeJS.Timeout;
}
// Kept across reloads in development, so no process is left behind.
const shared = globalThis as { outloudReady?: Ready };
const IDLE_MS = 4 * 60_000;

/**
 * Starting Claude Code takes about a second, which is too long in a conversation.
 * So the next one starts early and waits for its question.
 */
function keepReady(system: string) {
  if (shared.outloudReady?.system === system) {
    shared.outloudReady.timer?.refresh();
    return;
  }
  shared.outloudReady?.child.kill();
  const next = startClaude(system);
  next.timer = setTimeout(() => next.child.kill(), IDLE_MS);
  next.timer.unref();
  shared.outloudReady = next;
}

async function* claudeCode({ system, turns, signal }: Ask): AsyncGenerator<string> {
  const waiting = shared.outloudReady;
  const mine = waiting?.system === system ? waiting : startClaude(system);
  if (mine === waiting) shared.outloudReady = undefined;
  clearTimeout(mine.timer);
  const { child } = mine;
  const stop = () => child.kill();
  signal.addEventListener('abort', stop, { once: true });
  const content = `${turns.map((t) => `<${t.role}>\n${t.content}\n</${t.role}>`).join('\n\n')}

Write only the next assistant message, without tags.`;
  child.stdin.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content } })}\n`);
  try {
    for await (const line of createInterface({ input: child.stdout })) {
      const m = JSON.parse(line);
      const delta = m.type === 'stream_event' && m.event?.delta;
      if (delta?.type === 'text_delta') yield delta.text;
      if (m.type === 'result') {
        if (m.is_error) mine.failure = String(m.result ?? 'Claude could not answer.');
        break;
      }
    }
  } finally {
    signal.removeEventListener('abort', stop);
    child.kill();
  }
  if (mine.failure && !signal.aborted) throw new HttpError(502, mine.failure);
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

/** False on a site that has no AI to answer as Pip. */
export const pipCanTalk = () =>
  process.env.AI_PROVIDER === 'claude-code' || process.env.AI_PROVIDER === 'openai';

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
      throw new HttpError(
        503,
        "Pip can't talk here yet. Hints, the judge and every game still work.",
      );
  }
}

/** Gets the tutor ready to answer this kind of question quickly. Safe to call often. */
export function prepare(req: Request, system: string) {
  if (process.env.AI_PROVIDER === 'claude-code' && pick(req) === claudeCode) keepReady(system);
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
