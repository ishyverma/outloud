'use client';
import type { Language } from '@outloud/problems/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { post, stream } from '@/lib/client';
import { useVoice } from '@/lib/voice/use-voice';
import { Prose } from './prose';

export interface Line {
  id: string;
  role: 'learner' | 'tutor' | 'hint';
  text: string;
}
type Mode = 'chat' | 'review' | 'teachback';

export function Board(props: {
  slug: string;
  past: Line[];
  code: () => string;
  language: Language;
  interviewId?: string;
}) {
  const { slug, code, language, interviewId } = props;
  const [lines, setLines] = useState(props.past);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [aloud, setAloud] = useState(true);
  const [hints, setHints] = useState(0);
  const [mode, setMode] = useState<Mode>('chat');
  const bottom = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController>(null);
  const opened = useRef(false);

  const add = useCallback((role: Line['role'], text: string) => {
    const id = crypto.randomUUID();
    setLines((l) => [...l, { id, role, text }]);
    return id;
  }, []);

  async function send(text: string, as: Mode, viaVoice = false) {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    voice.hush();
    setError('');
    setBusy(true);
    const learnerLine = text ? add('learner', text) : undefined;
    const spoken = aloud && (viaVoice || Boolean(interviewId));
    let id: string | undefined;
    try {
      for await (const part of stream(
        '/api/tutor',
        { problemSlug: slug, mode: as, text, code: code(), language, spoken, interviewId },
        mine.signal,
      )) {
        id ??= add('tutor', '');
        setLines((l) => l.map((x) => (x.id === id ? { ...x, text: x.text + part } : x)));
        if (spoken) voice.feed(part);
      }
      if (spoken) voice.feed('', true);
    } catch (e) {
      if (mine.signal.aborted) return;
      setError((e as Error).message);
      // Put the words back so nobody has to say or type them twice.
      if (!id && learnerLine) {
        setLines((l) => l.filter((x) => x.id !== learnerLine));
        setDraft(text);
      }
    } finally {
      if (request.current === mine) setBusy(false);
    }
  }
  const voice = useVoice((text) => void send(text, mode, true));

  useEffect(() => {
    // The interviewer speaks first.
    if (interviewId && !props.past.length && !opened.current) {
      opened.current = true;
      void send('', 'chat');
    }
  });
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [lines, busy]);

  async function hint(level: number) {
    setError('');
    try {
      const { text } = await post<{ text: string }>('/api/hints', { problemSlug: slug, level });
      add('hint', text);
      setHints(level);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const listening = voice.state === 'listening';
  const talkLabel = {
    idle: voice.speaking ? 'Interrupt' : 'Talk',
    loading: 'Loading',
    listening: 'Done talking',
    transcribing:
      voice.progress > 0 && voice.progress < 1
        ? `Getting voice ready, ${Math.round(voice.progress * 100)}%`
        : 'Writing that down',
  }[voice.state];

  return (
    <section
      aria-label={interviewId ? 'Interviewer' : 'Tutor'}
      className="flex h-full min-h-0 flex-col bg-board text-chalk"
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-5" aria-live="polite" aria-busy={busy}>
        {lines.length === 0 && !busy && (
          <div className="max-w-[34ch]">
            <h2 className="text-2xl">Tell me what the problem is asking.</h2>
            <p className="mt-3 text-chalk-soft">
              Use your own words. Press Talk and think out loud, or type below. I can see your code.
            </p>
          </div>
        )}
        <div className="grid gap-5">
          {lines.map((l) => (
            <div
              key={l.id}
              className={l.role === 'learner' ? 'rounded-lg bg-board-lit px-4 py-3' : ''}
            >
              <p className="mb-1 text-sm text-chalk-soft">
                {l.role === 'learner'
                  ? 'You'
                  : l.role === 'hint'
                    ? 'Hint'
                    : interviewId
                      ? 'Interviewer'
                      : 'Tutor'}
              </p>
              <Prose>{l.text}</Prose>
            </div>
          ))}
          {busy && lines.at(-1)?.role !== 'tutor' && <p className="text-chalk-soft">Thinking</p>}
        </div>
        <div ref={bottom} />
      </div>

      {(error || voice.error) && (
        <p
          role="alert"
          className="mx-5 mb-3 rounded-lg bg-fail-wash px-3 py-2 text-[15px] text-fail"
        >
          {error || voice.error}
        </p>
      )}

      <div className="grid gap-3 border-t border-board-lit p-4">
        {!interviewId && (
          <div className="flex flex-wrap gap-2 text-[15px]">
            {hints < 3 ? (
              <button
                type="button"
                className="btn btn-board min-h-10 px-3"
                onClick={() => hint(hints + 1)}
              >
                {hints ? 'Bigger hint' : 'Give me a hint'}
              </button>
            ) : (
              hints < 4 && (
                <button
                  type="button"
                  className="btn btn-board min-h-10 px-3"
                  onClick={() => hint(4)}
                >
                  Show the approach
                </button>
              )
            )}
            <button
              type="button"
              className="btn btn-board min-h-10 px-3"
              disabled={busy}
              onClick={() =>
                send(
                  'Look at my code. What is the most important thing to fix or think about?',
                  'review',
                )
              }
            >
              Check my code
            </button>
            <button
              type="button"
              aria-pressed={mode === 'teachback'}
              className="btn btn-board min-h-10 px-3 aria-pressed:bg-chalk aria-pressed:text-ink"
              onClick={() => setMode((m) => (m === 'teachback' ? 'chat' : 'teachback'))}
            >
              {mode === 'teachback' ? "I'm explaining it" : 'Let me explain it'}
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            className={`btn btn-chalk min-h-14 flex-1 text-lg ${listening ? 'listening' : ''}`}
            disabled={voice.state === 'loading' || voice.state === 'transcribing' || busy}
            onClick={() => (listening ? voice.stop() : voice.listen())}
          >
            {talkLabel}
          </button>
          <button
            type="button"
            aria-pressed={aloud}
            className="btn btn-board min-h-14 px-3 text-[15px]"
            onClick={() => {
              if (aloud) voice.hush();
              setAloud(!aloud);
            }}
          >
            {aloud ? 'Voice on' : 'Voice off'}
          </button>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim() || busy) return;
            void send(draft.trim(), mode);
            setDraft('');
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={4000}
            aria-label="Type a message"
            placeholder={mode === 'teachback' ? 'Explain your solution' : 'Or type here'}
            className="min-h-11 min-w-0 flex-1 rounded-lg bg-board-lit px-3 text-chalk placeholder:text-chalk-soft"
          />
          <button type="submit" className="btn btn-board" disabled={busy || !draft.trim()}>
            Send
          </button>
        </form>
      </div>
    </section>
  );
}
