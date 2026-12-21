'use client';
import type { CompanySlug, Problem } from '@outloud/problems/shared';
import Link from 'next/link';
import { useState } from 'react';

type Row = Pick<Problem, 'slug' | 'title' | 'difficulty' | 'pattern' | 'companies'> & {
  solved: boolean;
};
const COMPANY: Record<CompanySlug, string> = {
  amazon: 'Amazon',
  google: 'Google',
  meta: 'Meta',
  microsoft: 'Microsoft',
};

export function Catalogue({ problems }: { problems: Row[] }) {
  const [company, setCompany] = useState<CompanySlug | 'all'>('all');
  const [pattern, setPattern] = useState('all');
  const patterns = [...new Set(problems.map((p) => p.pattern))].sort();
  const shown = problems.filter(
    (p) =>
      (company === 'all' || p.companies.includes(company)) &&
      (pattern === 'all' || p.pattern === pattern),
  );
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-2xl">
          {shown.length} {shown.length === 1 ? 'problem' : 'problems'}
          {company !== 'all' && ` for ${COMPANY[company]}`}
        </h2>
        <div className="flex flex-wrap gap-2">
          <fieldset className="flex rounded-lg border border-line bg-paper p-1">
            <legend className="sr-only">Company</legend>
            {(['all', ...Object.keys(COMPANY)] as (CompanySlug | 'all')[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={company === c}
                onClick={() => setCompany(c)}
                className="min-h-9 rounded-md px-2.5 text-[15px] aria-pressed:bg-ink aria-pressed:text-white sm:px-3"
              >
                {c === 'all' ? 'All' : COMPANY[c]}
              </button>
            ))}
          </fieldset>
          <select
            aria-label="Pattern"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="min-h-11 rounded-lg border border-line bg-paper px-3 text-[15px]"
          >
            <option value="all">Every pattern</option>
            {patterns.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>
      <ul className="mt-5 overflow-hidden rounded-xl bg-paper">
        {shown.map((p) => (
          <li key={p.slug} className="border-b border-wall last:border-0">
            <Link
              href={`/problems/${p.slug}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3.5 hover:bg-pass-wash sm:grid-cols-[1fr_12rem_5rem_4rem] sm:px-5"
            >
              <span className="font-medium">{p.title}</span>
              <span className="row-start-2 text-[15px] text-soft sm:row-start-auto">
                {p.pattern}
              </span>
              <span className="text-[15px] text-soft">{p.difficulty}</span>
              <span className="row-start-2 text-right text-[15px] text-pass sm:row-start-auto">
                {p.solved && 'Solved'}
              </span>
            </Link>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="px-5 py-10 text-soft">
            No {pattern.toLowerCase()} problems in this set yet. Choose another pattern.
          </li>
        )}
      </ul>
      {company !== 'all' && (
        <p className="mt-3 max-w-[70ch] text-[15px] text-soft">
          We chose these because they practise the kind of thinking {COMPANY[company]} interviews
          are known for. They are original problems, not leaked questions.
        </p>
      )}
    </section>
  );
}
