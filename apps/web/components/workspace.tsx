'use client';
import {
  LANGUAGES,
  type Language,
  type PublicProblem,
  starterCode,
  type Verdict,
} from '@outloud/problems/shared';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { draftKey, finalAnswers, post, saveDraft } from '@/lib/client';
import { Board, type Line } from './board';
import { Prose } from './prose';
import { Result } from './result';

const Editor = dynamic(() => import('./editor'), {
  ssr: false,
  loading: () => <p className="p-4 text-soft">Opening the editor</p>,
});
const NAMES: Record<Language, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  cpp: 'C++',
  java: 'Java',
};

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
    <span className={`tabular-nums ${left < 300 ? 'text-fail' : ''}`}>
      {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : 'Time is up'}
    </span>
  );
}

export function Workspace({
  problems,
  past,
  interview,
}: {
  problems: PublicProblem[];
  past: Line[];
  interview?: Interview;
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
  const latest = useRef('');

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
  }, [p, language, scope]);

  const edit = (code: string) => {
    latest.current = code;
    setSource(code);
    saveDraft(scope, p.slug, language, code);
  };
  const code = useCallback(() => latest.current, []);

  async function judge(kind: 'run' | 'submit') {
    if (running || (interview && !interview.canRun)) return;
    setRunning(kind);
    setError('');
    setResult(undefined);
    try {
      const { id } = await post<{ id: string }>('/api/submissions', {
        problemSlug: p.slug,
        language,
        source: latest.current,
        kind,
        interviewId: interview?.id,
      });
      for (let waited = 0; ; waited++) {
        await new Promise((r) => setTimeout(r, waited < 10 ? 250 : 800));
        const res = await fetch(`/api/submissions/${id}`);
        const { status, verdict } = await res.json();
        if (status === 'done') {
          setResult({ verdict, kind });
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
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      {interview && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 pb-3 sm:px-6">
          <h1 className="font-semibold">{interview.name} practice interview</h1>
          <Clock endsAt={interview.endsAt} />
          {problems.length > 1 &&
            problems.map((x, i) => (
              <button
                type="button"
                key={x.slug}
                aria-pressed={i === at}
                onClick={() => setAt(i)}
                className="rounded-md px-2.5 py-1.5 aria-pressed:bg-ink aria-pressed:text-white"
              >
                Problem {i + 1}
              </button>
            ))}
          <button
            type="button"
            className="btn btn-main ml-auto min-h-10"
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
      <div className="grid grid-cols-3 gap-1 px-2 pb-2 lg:hidden">
        {(['problem', 'code', 'talk'] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className="min-h-11 rounded-lg capitalize aria-pressed:bg-ink aria-pressed:text-white"
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-px bg-line lg:grid-cols-[minmax(17rem,1fr)_minmax(24rem,1.5fr)_minmax(20rem,1fr)]">
        <article className={`min-h-0 overflow-y-auto bg-paper p-5 ${pane('problem')}`}>
          {interview ? (
            <h2 className="text-2xl">{p.title}</h2>
          ) : (
            <h1 className="text-2xl">{p.title}</h1>
          )}
          <p className="mt-1 text-soft">
            {/* The pattern gives the approach away, so an interview doesn't show it. */}
            {p.difficulty}
            {!interview && `, ${p.pattern.toLowerCase()}`}
          </p>
          <div className="mt-5">
            <Prose>{p.statement}</Prose>
          </div>
          {p.samples.map((s, i) => (
            <div key={JSON.stringify(s.input)} className="mt-5">
              <h3 className="font-semibold">Example {i + 1}</h3>
              <pre className="mt-2 rounded-lg bg-wall p-3 font-mono text-sm whitespace-pre-wrap">
                {p.signature.params
                  .map((x, k) => `${x.name} = ${JSON.stringify(s.input[k])}`)
                  .join('\n')}
                {`\nreturns ${JSON.stringify(s.output)}`}
              </pre>
              {s.note && <p className="mt-2 text-[15px] text-soft">{s.note}</p>}
            </div>
          ))}
          <h3 className="mt-6 font-semibold">Limits</h3>
          <ul className="mt-2 grid gap-1 text-[15px]">
            {p.constraints.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </article>

        <div className={`flex min-h-0 min-w-0 flex-col bg-paper ${pane('code')}`}>
          <div className="flex flex-wrap items-center gap-2 border-b border-wall p-2">
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value as Language);
                localStorage.setItem('outloud:language', e.target.value);
              }}
              className="min-h-11 rounded-lg px-2"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {NAMES[l]}
                </option>
              ))}
            </select>
            {locked ? (
              <p className="ml-auto pr-2 text-[15px] text-soft">
                Running is off. Trace it by hand.
              </p>
            ) : (
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  className="btn btn-plain"
                  disabled={Boolean(running)}
                  onClick={() => judge('run')}
                >
                  {running === 'run' ? 'Running' : 'Run'}
                </button>
                <button
                  type="button"
                  className="btn btn-main"
                  disabled={Boolean(running)}
                  onClick={() => judge('submit')}
                >
                  {running === 'submit' ? 'Checking' : 'Submit'}
                </button>
              </div>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <Editor
              value={source}
              lang={language}
              onChange={edit}
              onRun={() => judge('run')}
              onSubmit={() => judge('submit')}
            />
          </div>
          {(result || error) && (
            <div role="status" className="max-h-[48%] overflow-y-auto border-t border-line">
              {error ? <p className="p-4 text-fail">{error}</p> : result && <Result {...result} />}
            </div>
          )}
        </div>

        <div className={`min-h-0 ${pane('talk')}`}>
          <Board
            slug={p.slug}
            past={past}
            code={code}
            language={language}
            interviewId={interview?.id}
          />
        </div>
      </div>
    </div>
  );
}
