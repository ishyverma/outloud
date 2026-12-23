'use client';
import {
  COMPANY_NAMES,
  type Company,
  PATTERNS,
  type Pattern,
  type Problem,
  SHEET_NAMES,
  type Sheet,
} from '@outloud/problems/shared';
import Link from 'next/link';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { Check } from './icons';
import { Path } from './path';
import { Pick as Dropdown, Tabs } from './tabs';

type Row = Pick<
  Problem,
  'slug' | 'title' | 'difficulty' | 'pattern' | 'classic' | 'companies' | 'sheets'
> & { solved: boolean };

const entries = <K extends string>(names: Record<K, string>) =>
  Object.entries(names) as [K, string][];
const FILTERS = {
  company: [['', 'Any company'], ...entries<Company>(COMPANY_NAMES)],
  list: [['', 'Any list'], ...entries<Sheet>(SHEET_NAMES)],
  pattern: [['', 'Any pattern'], ...PATTERNS.map((p): [Pattern, string] => [p, p])],
  level: [
    ['', 'Any level'],
    ['Easy', 'Easy'],
    ['Medium', 'Medium'],
    ['Hard', 'Hard'],
  ],
} satisfies Record<string, [string, string][]>;
type Filter = keyof typeof FILTERS;
const LABEL: Record<Filter, string> = {
  company: 'Company',
  list: 'List',
  pattern: 'Pattern',
  level: 'Difficulty',
};
const PAGE = 40;
const VIEWS = [
  ['path', 'Path'],
  ['list', 'All problems'],
] as const;

export function Catalogue({
  problems,
  start,
  here,
}: {
  problems: Row[];
  /** The pattern the next problem belongs to. */
  here: Pattern;
  start: Record<string, string | string[] | undefined>;
}) {
  const from = (k: string) => (typeof start[k] === 'string' ? (start[k] as string) : '');
  const [on, setOn] = useState<Record<Filter, string>>(() => ({
    company: from('company'),
    list: from('list'),
    pattern: from('pattern'),
    level: from('level'),
  }));
  const [words, setWords] = useState(from('q'));
  const [limit, setLimit] = useState(PAGE);
  const [view, setView] = useState<'path' | 'list'>(() =>
    [...Object.keys(FILTERS), 'q', 'view'].some(from) ? 'list' : 'path',
  );
  const top = useRef<HTMLElement>(null);
  const find = useDeferredValue(words.trim().toLowerCase());

  // The address keeps the filters, so going back from a problem returns to the same list.
  useEffect(() => {
    const q = new URLSearchParams(
      Object.entries({ ...on, q: find }).filter(([, v]) => v && view === 'list'),
    );
    if (view === 'list' && !q.size) q.set('view', 'list');
    history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  }, [on, find, view]);

  const shown = problems.filter(
    (p) =>
      (!on.company || p.companies.includes(on.company as Company)) &&
      (!on.list || p.sheets.includes(on.list as Sheet)) &&
      (!on.pattern || p.pattern === on.pattern) &&
      (!on.level || p.difficulty === on.level) &&
      `${p.title} ${p.classic.title} ${p.classic.number}`.toLowerCase().includes(find),
  );

  return (
    <section ref={top} className="scroll-mt-6">
      <Tabs
        label="Show problems as"
        options={VIEWS}
        value={view}
        onChange={setView}
        className="mb-8"
      />
      {view === 'path' ? (
        <Path
          here={here}
          stops={PATTERNS.map((name) => {
            const mine = problems.filter((p) => p.pattern === name);
            return { name, total: mine.length, done: mine.filter((p) => p.solved).length };
          })}
          onOpen={(pattern) => {
            setOn({ company: '', list: '', level: '', pattern });
            setWords('');
            setLimit(PAGE);
            setView('list');
            top.current?.scrollIntoView({ block: 'start' });
          }}
        />
      ) : (
        list()
      )}
    </section>
  );

  function list() {
    return (
      <>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            aria-label="Search problems"
            value={words}
            onChange={(e) => {
              setWords(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search, or type a LeetCode number"
            className="field min-w-0 flex-1 basis-60"
          />
          {(Object.keys(FILTERS) as Filter[]).map((f) => (
            <Dropdown
              key={f}
              label={LABEL[f]}
              options={FILTERS[f] as [string, string][]}
              value={on[f]}
              onChange={(v) => {
                setOn((o) => ({ ...o, [f]: v }));
                setLimit(PAGE);
              }}
              className="max-sm:flex-1 max-sm:basis-[40%]"
            />
          ))}
        </div>
        <p className="mt-5 text-soft" aria-live="polite">
          {shown.length} {shown.length === 1 ? 'problem' : 'problems'}
        </p>
        <ul className="mt-2">
          {shown.slice(0, limit).map((p) => (
            <li key={p.slug} className="border-t border-line">
              <Link
                href={`/problems/${p.slug}`}
                className="-mx-3 grid grid-cols-[1fr_auto] items-baseline gap-x-6 rounded-lg px-3 py-3 hover:bg-panel md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_4rem]"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    {p.title}
                    {p.solved && (
                      <>
                        <Check className="size-4 shrink-0 text-good" />
                        <span className="sr-only">Solved</span>
                      </>
                    )}
                  </span>
                  <span className="block truncate text-[13px] text-soft">{p.classic.title}</span>
                </span>
                <span className="truncate text-[13px] text-soft max-md:order-1 max-md:col-span-2">
                  {p.companies
                    .slice(0, 3)
                    .map((c) => COMPANY_NAMES[c])
                    .join(', ')}
                  {p.companies.length > 3 && ` +${p.companies.length - 3}`}
                </span>
                <span className="text-[13px] text-soft md:text-right">{p.difficulty}</span>
              </Link>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="border-t border-line py-10 text-soft">
              Nothing matches. Try fewer filters.
            </li>
          )}
        </ul>
        {shown.length > limit && (
          <button type="button" className="btn btn-quiet mt-5" onClick={() => setLimit(limit + 80)}>
            Show more
          </button>
        )}
        <p className="mt-10 max-w-[70ch] text-[13px] text-soft">
          The small grey name is the well-known LeetCode question that trains the same idea. Company
          tags show where candidates often report it. We put them together by hand, so treat them as
          a guide and not an official list.
        </p>
      </>
    );
  }
}
