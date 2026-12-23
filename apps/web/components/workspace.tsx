'use client';
import {
  COMPANY_NAMES,
  LANGUAGES,
  type Language,
  type PublicProblem,
  SHEET_NAMES,
  starterCode,
  type Verdict,
} from '@outloud/problems/shared';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { draftKey, finalAnswers, post, saveDraft } from '@/lib/client';
import { sounds } from '@/lib/sounds';
import { Board, type Line, type Tutor } from './board';
import { File } from './icons';
import { Prose } from './prose';
import { Result } from './result';
import { Pick, Tabs } from './tabs';
import { Win } from './win';

const Editor = dynamic(() => import('./editor'), {
  ssr: false,
  loading: () => <p className="p-5 text-soft">Opening the editor</p>,
});
const NAMES: Record<Language, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  cpp: 'C++',
  java: 'Java',
};
const FILES: Record<Language, string> = {
  python: 'solution.py',
  javascript: 'solution.js',
  cpp: 'solution.cpp',
  java: 'Solution.java',
};
const LANGUAGE_OPTIONS = LANGUAGES.map((l) => [l, NAMES[l]] as const);
const kebab = (s: string) =>
  s
    .toLowerCase()
    .replace(/[()'?,]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const PANES = [
  ['problem', 'Problem'],
  ['code', 'Code'],
  ['talk', 'Talk'],
] as const;

interface Interview {
  id: string;
  name: string;
  canRun: boolean;
  endsAt: number;
}

function Clock({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  const left = Math.max(0, Math.floor((endsAt - now) / 1000));
  return (
    <span className={`tabular-nums ${left < 300 ? 'text-bad' : 'text-soft'}`}>
      {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : 'Time is up'}
    </span>
  );
}

export function Workspace({
  problems,
  past,
  interview,
  points = 0,
  side,
  duelId,
  onJudged,
}: {
  problems: PublicProblem[];
  past: Line[];
  interview?: Interview;
  /** What the learner had when the page opened. */
  points?: number;
  /** Replaces the tutor, in a duel. */
  side?: ReactNode;
  duelId?: string;
  onJudged?: (verdict: Verdict, kind: 'run' | 'submit') => void;
}) {
  const router = useRouter();
  const [at, setAt] = useState(0);
  const p = problems[at] as PublicProblem;
  const scope = interview?.id ?? 'practice';
  const [language, setLanguage] = useState<Language>('python');
  const [source, setSource] = useState('');
  const [tab, setTab] = useState<'problem' | 'code' | 'talk'>('problem');
  const [running, setRunning] = useState<'run' | 'submit'>();
  const [result, setResult] = useState<{ verdict: Verdict; kind: 'run' | 'submit' }>();
  const [error, setError] = useState('');
  const [ending, setEnding] = useState<'sure' | 'busy'>();
  const [edited, setEdited] = useState(false);
  const [pointed, setPointed] = useState<[number, number]>();
  const latest = useRef('');
  const tutor = useRef<Tutor>(null);

  useEffect(() => {
    const saved = localStorage.getItem('outloud:language') as Language | null;
    if (saved && LANGUAGES.includes(saved)) setLanguage(saved);
  }, []);
  useEffect(() => {
    const code =
      localStorage.getItem(draftKey(scope, p.slug, language)) ?? starterCode(p.signature, language);
    latest.current = code;
    setSource(code);
    setResult(undefined);
    setError('');
    setEdited(false);
    setPointed(undefined);
  }, [p, language, scope]);

  const edit = (code: string) => {
    latest.current = code;
    setSource(code);
    setEdited(true);
    saveDraft(scope, p.slug, language, code);
  };
  const code = useCallback(() => latest.current, []);

  async function judge(kind: 'run' | 'submit') {
    if (running || (interview && !interview.canRun)) return;
    setRunning(kind);
    setError('');
    setResult(undefined);
    setEdited(false);
    try {
      const { id } = await post<{ id: string }>('/api/submissions', {
        problemSlug: p.slug,
        language,
        source: latest.current,
        kind,
        interviewId: interview?.id,
        duelId,
      });
      for (let waited = 0; ; waited++) {
        await new Promise((r) => setTimeout(r, waited < 10 ? 250 : 800));
        const res = await fetch(`/api/submissions/${id}`);
        const { status, verdict } = await res.json();
        if (status === 'done') {
          setResult({ verdict, kind });
          const passed = verdict.status === 'accepted';
          const solved = passed && kind === 'submit';
          if (!interview && !duelId) (solved ? sounds.win : passed ? sounds.right : sounds.wrong)();
          onJudged?.(verdict, kind);
          tutor.current?.judged(passed, solved);
          break;
        }
        if (waited > 120)
          throw new Error('The judge is not answering. Check that it is running, then try again.');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(undefined);
    }
  }

  async function end() {
    if (!interview) return;
    if (!ending) return setEnding('sure');
    setEnding('busy');
    try {
      await post(`/api/interviews/${interview.id}/finish`, { answers: finalAnswers(interview.id) });
    } catch {
      // The interview has ended either way. Its page offers to write the report again.
    }
    router.refresh();
  }

  const locked = interview && !interview.canRun;
  const pane = (name: typeof tab) => (tab === name ? '' : 'max-lg:hidden');

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col px-4 pb-4 sm:px-6">
      {interview && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pb-3">
          <h1>{interview.name} practice interview</h1>
          <Clock endsAt={interview.endsAt} />
          {problems.length > 1 && (
            <Tabs
              label="Problem"
              options={problems.map((x, i) => [x.slug, `Problem ${i + 1}`] as const)}
              value={p.slug}
              onChange={(slug) => setAt(problems.findIndex((x) => x.slug === slug))}
            />
          )}
          <button
            type="button"
            className={`btn ml-auto ${ending ? 'btn-main' : 'btn-quiet'}`}
            disabled={ending === 'busy'}
            onBlur={() => ending === 'sure' && setEnding(undefined)}
            onClick={end}
          >
            {ending === 'busy'
              ? 'Writing your report'
              : ending
                ? 'End it and get my report'
                : 'End interview'}
          </button>
        </div>
      )}
      <Tabs label="Show" options={PANES} value={tab} onChange={setTab} className="mb-3 lg:hidden" />

      <div className="grid min-h-0 flex-1 gap-7 lg:grid-cols-[minmax(15rem,1fr)_minmax(24rem,1.9fr)_minmax(16rem,1fr)]">
        <article className={`min-h-0 overflow-y-auto pt-1 pr-2 ${pane('problem')}`}>
          {interview ? (
            <h2 className="text-xl">{p.title}</h2>
          ) : (
            <h1 className="text-xl">{p.title}</h1>
          )}
          {/* The pattern and the classic give the approach away, so an interview shows neither. */}
          <p className="mt-1 text-[13px] text-soft">
            {p.difficulty}
            {!interview && (
              <>
                {' · '}
                {p.pattern}
                {' · '}
                <a
                  href={`https://leetcode.com/problems/${kebab(p.classic.title)}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="link underline"
                >
                  LeetCode {p.classic.number}
                </a>
              </>
            )}
          </p>
          {!interview && (
            <ul
              aria-label="Often reported at"
              title="Where candidates often report this classic. Put together by hand, not official."
              className="mt-3 flex flex-wrap gap-1.5"
            >
              {p.companies.map((c) => (
                <li key={c} className="tag">
                  {COMPANY_NAMES[c]}
                </li>
              ))}
              {p.sheets.map((s) => (
                <li key={s} className="tag border-dashed">
                  {SHEET_NAMES[s]}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5">
            <Prose>{p.statement}</Prose>
          </div>
          {p.samples.map((s, i) => (
            <div key={JSON.stringify(s.input)} className="mt-6">
              <h3 className="text-[13px] text-soft">Example {i + 1}</h3>
              <pre className="mt-1.5 font-mono text-[13px] leading-6 whitespace-pre-wrap">
                {p.signature.params
                  .map((x, k) => `${x.name} = ${JSON.stringify(s.input[k])}`)
                  .join('\n')}
                {'\n'}returns {JSON.stringify(s.output)}
              </pre>
              {s.note && <p className="mt-1 text-soft">{s.note}</p>}
            </div>
          ))}
          <h3 className="mt-6 text-[13px] text-soft">Limits</h3>
          <ul className="mt-1.5 grid gap-1">
            {p.constraints.map((c) => (
              <li key={c}>
                <Prose>{c}</Prose>
              </li>
            ))}
          </ul>
        </article>

        <div className={`flex min-h-0 min-w-0 flex-col gap-3 ${pane('code')}`}>
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-line bg-panel p-2">
            <Pick
              label="Language"
              options={LANGUAGE_OPTIONS}
              value={language}
              onChange={(l) => {
                setLanguage(l);
                localStorage.setItem('outloud:language', l);
              }}
              className="border-transparent bg-transparent"
            />
            {locked ? (
              <p className="ml-auto pr-2 text-[13px] text-soft">
                Running is off. Trace it by hand.
              </p>
            ) : (
              <div className="ml-auto flex gap-1.5">
                <button
                  type="button"
                  className="btn hover:bg-raised"
                  title="⌘ or Ctrl + Enter"
                  disabled={Boolean(running)}
                  onClick={() => judge('run')}
                >
                  {running === 'run' ? 'Running' : 'Run'}
                </button>
                <button
                  type="button"
                  className="btn btn-main"
                  title="⌘ or Ctrl + Shift + Enter"
                  disabled={Boolean(running)}
                  onClick={() => judge('submit')}
                >
                  {running === 'submit' ? 'Checking' : 'Submit'}
                </button>
              </div>
            )}
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel">
            <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line px-4">
              <File className="size-4 shrink-0 text-soft" />
              <span className="font-medium">{FILES[language]}</span>
              <span className="min-w-0 flex-1 truncate text-soft">
                {interview ? 'interview' : kebab(p.pattern)}/{p.slug}
              </span>
              {edited && (
                <span className="rounded-md bg-note-tint px-2 text-[13px] leading-6 text-note">
                  Edited
                </span>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <Editor
                value={source}
                lang={language}
                lines={pointed}
                onChange={edit}
                onRun={() => judge('run')}
                onSubmit={() => judge('submit')}
              />
            </div>
            {(result || error) && (
              <div
                role="status"
                className="max-h-[50%] shrink-0 overflow-y-auto border-t border-line p-4"
              >
                {error ? <p className="text-bad">{error}</p> : result && <Result {...result} />}
                {!interview &&
                  !duelId &&
                  result?.kind === 'submit' &&
                  result.verdict.status === 'accepted' && (
                    <Win
                      slug={p.slug}
                      gained={(now) => now - points}
                      onExplain={() => {
                        setTab('talk');
                        tutor.current?.explain();
                      }}
                    />
                  )}
              </div>
            )}
          </div>
        </div>

        <div className={`min-h-0 ${pane('talk')}`}>
          {side ?? (
            <Board
              slug={p.slug}
              past={past}
              code={code}
              language={language}
              interviewId={interview?.id}
              onPoint={setPointed}
              pointing={Boolean(pointed)}
              tutor={tutor}
            />
          )}
        </div>
      </div>
    </div>
  );
}
