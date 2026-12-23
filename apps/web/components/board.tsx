'use client';
import type { Language } from '@outloud/problems/shared';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { post, stream } from '@/lib/client';
import { type Mood, moodIn, type TutorMood } from '@/lib/moods';
import { pointedLines, readable } from '@/lib/voice/sentences';
import { useVoice } from '@/lib/voice/use-voice';
import { Mic, Mute, Sound } from './icons';
import { Pip } from './pip';
import { Prose } from './prose';

export interface Line {
  id: string;
  role: 'learner' | 'tutor' | 'hint';
  text: string;
}
type Mode = 'chat' | 'review' | 'teachback' | 'draw' | 'hello' | 'result';
/** Lets the page tell the tutor that something happened. */
export interface Tutor {
  judged: (passed: boolean, solved: boolean) => void;
  explain: () => void;
}

/** Bars that move with the learner's voice. */
function Meter({ level }: { level: () => number }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bars = [...(box.current?.children ?? [])] as HTMLElement[];
    const heights = bars.map(() => 0);
    const t = setInterval(() => {
      heights.shift();
      heights.push(level());
      bars.forEach((b, i) => {
        b.style.transform = `scaleY(${0.14 + (heights[i] ?? 0) * 0.86})`;
      });
    }, 60);
    return () => clearInterval(t);
  }, [level]);
  return (
    <span
      ref={box}
      aria-hidden="true"
      className="flex h-7 flex-1 items-center justify-center gap-1"
    >
      {Array.from({ length: 22 }, (_, i) => (
        <span
          key={i}
          className="h-full w-1 rounded-full bg-text"
          style={{ transform: 'scaleY(.14)' }}
        />
      ))}
    </span>
  );
}

export function Board(props: {
  slug: string;
  past: Line[];
  code: () => string;
  language: Language;
  interviewId?: string;
  onPoint: (lines: [number, number] | undefined) => void;
  /** True while the tutor is talking about some lines. */
  pointing: boolean;
  tutor: RefObject<Tutor | null>;
}) {
  const { slug, code, language, interviewId, onPoint } = props;
  const [lines, setLines] = useState(props.past);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [aloud, setAloud] = useState(true);
  const [hints, setHints] = useState(0);
  const [mode, setMode] = useState<'chat' | 'teachback'>('chat');
  const [feeling, setFeeling] = useState<TutorMood>('calm');
  /** A mood the page asks for, for a moment. */
  const [moment, setMoment] = useState<Mood | undefined>('wave');
  const bottom = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController>(null);
  const opened = useRef(false);
  /** What they said that has had no reply yet, in case they carry on talking. */
  const unanswered = useRef<{ id: string; text: string }>(null);

  const add = useCallback((role: Line['role'], text: string) => {
    const id = crypto.randomUUID();
    setLines((l) => [...l, { id, role, text }]);
    return id;
  }, []);

  async function send(said: string, as: Mode) {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    voice.hush();
    onPoint(undefined);
    setError('');
    setBusy(true);
    let text = said;
    const open = unanswered.current;
    if (open && text) {
      // They paused, we started to answer, and they went on. It is one thought.
      text = `${open.text} ${text}`;
      setLines((l) => l.filter((x) => x.id !== open.id));
    }
    const learnerLine = text ? add('learner', text) : undefined;
    unanswered.current = learnerLine ? { id: learnerLine, text } : null;
    let id: string | undefined;
    let reply = '';
    try {
      for await (const part of stream(
        '/api/tutor',
        { problemSlug: slug, mode: as, text, code: code(), language, spoken: aloud, interviewId },
        mine.signal,
      )) {
        unanswered.current = null;
        id ??= add('tutor', '');
        reply += part;
        const now = reply;
        const mood = moodIn(now);
        if (mood) setFeeling(mood);
        setLines((l) => l.map((x) => (x.id === id ? { ...x, text: now } : x)));
        const at = pointedLines(now);
        if (at && at.join() !== pointed.current) {
          pointed.current = at.join();
          onPoint(at);
        }
        if (aloud) voice.feed(part, false, mood);
      }
      if (aloud) voice.feed('', true, moodIn(reply));
      if (!id && !mine.signal.aborted) throw new Error('No answer came back. Try again.');
    } catch (e) {
      if (mine.signal.aborted) return;
      setError((e as Error).message);
      unanswered.current = null;
      // Put the words back so nobody has to say or type them twice.
      if (!id && learnerLine) {
        setLines((l) => l.filter((x) => x.id !== learnerLine));
        setDraft(text);
      }
    } finally {
      pointed.current = '';
      if (request.current === mine) setBusy(false);
    }
  }
  const pointed = useRef('');
  const voice = useVoice((text) => void send(text, mode));
  const live = voice.call === 'live';

  async function talk() {
    if (voice.call !== 'off') return voice.end();
    setAloud(true);
    // The tutor says hello while the microphone gets ready, so the call starts like a call.
    if ((await voice.start()) && !lines.length && !interviewId) void send('', 'hello');
  }

  useEffect(() => {
    props.tutor.current = {
      judged: (passed, solved) => {
        // In an interview nobody comments on your test results.
        if (interviewId) return;
        setMoment(solved ? 'proud' : passed ? 'happy' : 'caring');
        if (live) void send('', 'result');
      },
      explain: () => {
        setMode('teachback');
        void send('I solved it. Let me explain my solution to you.', 'teachback');
      },
    };
  });
  useEffect(() => {
    // Has the tutor ready before the first question.
    if (!interviewId)
      void fetch('/api/tutor', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ problemSlug: slug }),
      }).catch(() => {});
  }, [slug, interviewId]);
  useEffect(() => {
    // The interviewer speaks first.
    if (interviewId && !props.past.length && !opened.current) {
      opened.current = true;
      void send('', 'chat');
    }
  });
  useEffect(
    () => () => {
      request.current?.abort();
      // If the page comes straight back, the interviewer still has to open.
      opened.current = false;
    },
    [],
  );
  useEffect(() => {
    if (!moment || moment === 'sleepy') return;
    // Only ends the mood it was started for. A newer one gets its full time.
    const end = () => setMoment((m) => (m === moment ? undefined : m));
    const t = setTimeout(end, moment === 'proud' ? 4500 : 2800);
    return () => clearTimeout(t);
  }, [moment]);
  useEffect(() => {
    // Left alone for two minutes, Pip dozes off. Any sign of life wakes it.
    let t: ReturnType<typeof setTimeout>;
    const awake = () => {
      clearTimeout(t);
      setMoment((m) => (m === 'sleepy' ? 'surprised' : m));
      t = setTimeout(() => setMoment('sleepy'), 120_000);
    };
    awake();
    addEventListener('pointermove', awake, { passive: true });
    addEventListener('keydown', awake);
    return () => {
      clearTimeout(t);
      removeEventListener('pointermove', awake);
      removeEventListener('keydown', awake);
    };
  }, []);
  useEffect(() => {
    setAloud(!localStorage.getItem('outloud:quiet'));
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [lines, busy, voice.caption]);

  async function hint(level: number) {
    setError('');
    try {
      const { text } = await post<{ text: string }>('/api/hints', { problemSlug: slug, level });
      add('hint', text);
      setHints(level);
      if (aloud && live) voice.feed(text, true);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const waiting = busy && lines.at(-1)?.role !== 'tutor';
  const state = voice.hearing
    ? 'Listening'
    : waiting
      ? 'Thinking'
      : voice.speaking
        ? 'Speaking'
        : 'Your turn';
  const mood: Mood = voice.hearing
    ? 'listening'
    : waiting
      ? 'thinking'
      : busy || voice.speaking
        ? feeling
        : (moment ?? (live && lines.at(-1)?.role === 'learner' ? 'listening' : feeling));
  const who = { learner: 'You', hint: 'Hint', tutor: interviewId ? 'Interviewer' : 'Pip' };
  const problem = error || voice.error;

  return (
    <section aria-label={who.tutor} className="flex h-full min-h-0 flex-col">
      <div className="poster h-52 shrink-0 rounded-[1.6rem] max-lg:h-44 [@media(height<44rem)]:h-32">
        <Pip
          mood={mood}
          level={voice.loud}
          look={props.pointing ? -1 : undefined}
          glasses={Boolean(interviewId)}
          className="absolute! -bottom-12 left-1/2 size-64 -translate-x-1/2 max-lg:size-56 [@media(height<44rem)]:size-44"
        />
        <p
          role="status"
          className="absolute bottom-3 left-3 rounded-full bg-ink px-3 py-0.5 text-[13px] font-medium text-white"
        >
          {live || waiting || voice.speaking ? state : who.tutor}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-3" aria-live="polite" aria-busy={busy}>
        {lines.length === 0 && !busy && !voice.caption && (
          <p className="mx-auto max-w-[30ch] text-center text-soft">
            {interviewId
              ? 'Say hello when you are ready.'
              : "Hi, I'm Pip! Tell me what you think this problem wants. I can hear you and see your code."}
          </p>
        )}
        <div className="grid gap-4">
          {lines.map((l) => (
            <div
              key={l.id}
              className={`arrive ${l.role === 'learner' ? 'ml-8 justify-self-end rounded-2xl rounded-br-md bg-raised px-3.5 py-2' : ''}`}
            >
              <p className={l.role === 'hint' ? 'text-[13px] text-soft' : 'sr-only'}>
                {who[l.role]}
              </p>
              <Prose>{l.role === 'learner' ? l.text : readable(l.text)}</Prose>
            </div>
          ))}
          {voice.caption && (
            <p className="arrive ml-8 justify-self-end rounded-2xl rounded-br-md bg-raised px-3.5 py-2 text-soft">
              {voice.caption}
            </p>
          )}
        </div>
        <div ref={bottom} />
      </div>

      {problem && (
        <p role="alert" className="py-2 text-bad">
          {problem}
        </p>
      )}
      {voice.blocked && (
        <button type="button" className="btn btn-quiet my-2" onClick={voice.unlock}>
          <Sound /> Turn the sound on
        </button>
      )}

      <div className="grid gap-3 pt-3">
        <div className="flex h-12 items-center gap-3">
          {live ? (
            <>
              <Meter level={voice.micLoud} />
              <button type="button" className="btn btn-quiet" onClick={talk}>
                End
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-pip h-11 flex-1"
              disabled={voice.call === 'loading'}
              onClick={talk}
            >
              <Mic />
              {voice.call === 'off'
                ? 'Start talking'
                : voice.progress > 0 && voice.progress < 1
                  ? `Getting voice ready, ${Math.round(voice.progress * 100)}%`
                  : 'Getting voice ready'}
            </button>
          )}
          <button
            type="button"
            aria-pressed={aloud}
            aria-label="Read replies aloud"
            title={aloud ? 'Replies are read aloud' : 'Replies are silent'}
            className="link grid size-9 shrink-0 place-items-center"
            onClick={() => {
              if (aloud) voice.hush();
              if (aloud) localStorage.setItem('outloud:quiet', '1');
              else localStorage.removeItem('outloud:quiet');
              setAloud(!aloud);
            }}
          >
            {aloud ? <Sound className="size-5" /> : <Mute className="size-5" />}
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            void send(draft.trim(), mode);
            setDraft('');
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={4000}
            aria-label="Type a message"
            placeholder={mode === 'teachback' ? 'Explain your solution' : 'Or type'}
            className="field h-10 w-full"
          />
        </form>
        {!interviewId && (
          <div className="flex flex-wrap gap-x-3 text-[13px]">
            {hints < 4 && (
              <button type="button" className="link min-h-8" onClick={() => hint(hints + 1)}>
                {hints === 0 ? 'Give me a hint' : hints < 3 ? 'Bigger hint' : 'Show the approach'}
              </button>
            )}
            <button
              type="button"
              className="link min-h-8"
              onClick={() =>
                send(
                  'Look at my code. What is the most important thing to fix or think about?',
                  'review',
                )
              }
            >
              Check my code
            </button>
            <button type="button" className="link min-h-8" onClick={() => send('', 'draw')}>
              Draw it
            </button>
            <button
              type="button"
              aria-pressed={mode === 'teachback'}
              className="link min-h-8"
              onClick={() => setMode((m) => (m === 'teachback' ? 'chat' : 'teachback'))}
            >
              {mode === 'teachback' ? "I'm explaining" : 'Let me explain'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
