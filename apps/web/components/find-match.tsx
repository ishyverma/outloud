'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { type GameMode, MODES } from '@/lib/game';
import { Pip } from './pip';

/** How long to look for a person before offering the bot, and before playing it. */
const OFFER_BOT = 6;
const PLAY_BOT = 15;

export function FindMatch({ mode, rating }: { mode: GameMode; rating: number }) {
  const router = useRouter();
  const [waited, setWaited] = useState(0);
  const [error, setError] = useState('');
  const gone = useRef(false);

  useEffect(() => {
    gone.current = false;
    const go = (duel: string) => {
      if (gone.current) return;
      gone.current = true;
      router.replace(`/duel/${duel}`);
    };
    const send = (method: string, url: string, body?: object) =>
      fetch(url, {
        method,
        headers: { 'content-type': 'application/json' },
        body: body && JSON.stringify(body),
      }).then((r) => (r.ok ? r.json() : Promise.reject(r)));
    // Listen first, so a match made the moment we join is never missed.
    const live = new EventSource('/api/live');
    live.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'matched') go(m.duel);
    };
    let joined = false;
    const join = () => {
      if (joined) return;
      joined = true;
      send('POST', '/api/play', { mode })
        .then((r) => r.duel && go(r.duel))
        .catch(() => setError('Could not reach the server. Try again.'));
    };
    live.onopen = join;
    const fallback = setTimeout(join, 1500);
    const started = Date.now();
    const tick = setInterval(async () => {
      const s = Math.floor((Date.now() - started) / 1000);
      setWaited(s);
      if (s > 0 && s % 3 === 0) {
        const r = await send('GET', `/api/play?mode=${mode}`).catch(() => undefined);
        if (r?.duel) go(r.duel);
      }
      if (s >= PLAY_BOT) playBot();
    }, 1000);
    const playBot = () =>
      send('POST', '/api/play/bot', { mode })
        .then((r) => go(r.duel))
        .catch(() => setError('Could not start a game. Try again.'));
    window.addEventListener('outloud:bot', playBot);
    return () => {
      clearTimeout(fallback);
      clearInterval(tick);
      live.close();
      window.removeEventListener('outloud:bot', playBot);
      if (!gone.current) void fetch('/api/play', { method: 'DELETE', keepalive: true });
    };
  }, [mode, router]);

  return (
    <main className="mx-auto grid max-w-xl justify-items-center px-4 pt-10 pb-24 text-center">
      <div className="poster grid h-72 w-full place-items-center rounded-[2rem]">
        <Pip mood="listening" className="size-80 translate-y-10" />
        <span className="search-ring" aria-hidden="true" />
      </div>
      <h1 className="mt-8 text-4xl">Finding an opponent</h1>
      <p className="mt-2 text-soft" role="status">
        {MODES[mode].name} near {rating}. {waited}s
      </p>
      {error && <p className="mt-3 text-bad">{error}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {waited >= OFFER_BOT && (
          <button
            type="button"
            className="btn btn-pip arrive h-12 rounded-full px-6"
            onClick={() => window.dispatchEvent(new Event('outloud:bot'))}
          >
            Play Pip bot now
          </button>
        )}
        <Link href="/play" className="btn btn-quiet h-12 rounded-full px-6">
          Cancel
        </Link>
      </div>
      <p className="mt-6 max-w-[40ch] text-[13px] text-soft">
        If nobody is free in {PLAY_BOT} seconds, you play Pip bot, a computer player near your
        rating. Bot games count for your rating too.
      </p>
    </main>
  );
}

/** A friend challenge: makes the duel, then shows its link. */
export function MakeChallenge({ mode }: { mode: GameMode }) {
  const router = useRouter();
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/duels', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((r) => router.replace(`/duel/${r.duel}`))
      .catch(() => setError('Could not make a challenge. Try again.'));
  }, [mode, router]);
  return (
    <main className="mx-auto max-w-xl px-4 pt-24 text-center">
      <p className="t-shimmer text-xl">Making your challenge link</p>
      {error && <p className="mt-3 text-bad">{error}</p>}
    </main>
  );
}
