import 'server-only';
import { sql } from '@outloud/db';
import postgres from 'postgres';
import { db } from './db';

/**
 * Live updates for duels and matchmaking.
 *
 * Every web server keeps one Postgres connection listening on one channel and
 * passes each message to the browsers it holds. A message sent from any server
 * reaches every server, so they can be added freely behind a load balancer.
 */
type Listener = (data: Record<string, unknown>) => void;
const CHANNEL = 'outloud_live';

const store = globalThis as {
  outloudLive?: { topics: Map<string, Set<Listener>>; ready: Promise<unknown> };
};

function hub() {
  if (!store.outloudLive) {
    const topics = new Map<string, Set<Listener>>();
    // Listening needs a connection of its own, which a pooled address can't give.
    const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
    if (!url) throw new Error('Set DATABASE_URL.');
    const ready = postgres(url, { max: 1, onnotice: () => {} }).listen(CHANNEL, (payload) => {
      try {
        const { topic, ...data } = JSON.parse(payload) as { topic: string };
        for (const send of topics.get(topic) ?? []) send(data);
      } catch {
        // A malformed message is dropped. Only this server writes to the channel.
      }
    });
    store.outloudLive = { topics, ready };
  }
  return store.outloudLive;
}

/** Topics: `learner:<id>` for matchmaking, `duel:<id>` for a game in progress. */
export async function publish(topic: string, data: Record<string, unknown>) {
  await db().execute(sql`select pg_notify(${CHANNEL}, ${JSON.stringify({ topic, ...data })})`);
}

/** A browser's stream of server-sent events for some topics. */
export async function stream(topics: string[], signal: AbortSignal) {
  const { topics: all, ready } = hub();
  await ready;
  const encoder = new TextEncoder();
  let stop = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const send: Listener = (data) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      for (const t of topics) {
        if (!all.has(t)) all.set(t, new Set());
        all.get(t)?.add(send);
      }
      // Keeps proxies from closing a quiet connection.
      const beat = setInterval(() => controller.enqueue(encoder.encode(': beat\n\n')), 20_000);
      controller.enqueue(encoder.encode('retry: 2000\n\n'));
      stop = () => {
        clearInterval(beat);
        for (const t of topics) {
          all.get(t)?.delete(send);
          if (!all.get(t)?.size) all.delete(t);
        }
        try {
          controller.close();
        } catch {
          // Already closed by the browser.
        }
      };
      signal.addEventListener('abort', stop, { once: true });
    },
    cancel: () => stop(),
  });
  return new Response(body, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    },
  });
}
