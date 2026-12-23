import type { ShownCase, Verdict } from '@outloud/problems/shared';

const TITLE: Record<Verdict['status'], string> = {
  accepted: 'Accepted',
  'wrong-answer': 'Wrong answer',
  'runtime-error': 'Your code crashed',
  'time-limit': 'Too slow',
  'memory-limit': 'Out of memory',
  'output-limit': 'Too much output',
  'compile-error': "Your code didn't compile",
  'judge-error': 'The judge had a problem',
};

const times = (exponent: number) => {
  const x = 2 ** exponent;
  return x < 1.15 ? 'stayed about the same' : `grew about ${x.toFixed(1)}×`;
};

function Case({ c }: { c: ShownCase }) {
  const rows = [
    ['Input', c.input],
    ['Expected', c.expected],
    ['Your answer', c.got],
    ['Printed', c.printed?.trimEnd()],
    ['Error', c.error],
  ].filter(([, v]) => v);
  return (
    <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[6.5rem_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-soft">{k}</dt>
          <dd className="font-mono text-[13px] break-words whitespace-pre-wrap">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Result({ verdict: v, kind }: { verdict: Verdict; kind: 'run' | 'submit' }) {
  const good = v.status === 'accepted';
  return (
    <div className="grid gap-3">
      <p>
        <span className={`font-medium ${good ? 'text-good' : 'text-bad'}`}>
          {good && kind === 'run' ? 'The examples pass' : TITLE[v.status]}
        </span>
        {v.total > 0 && v.status !== 'compile-error' && (
          <span className="ml-3 text-soft">
            {v.passed} of {v.total} tests passed
            {good && v.runtimeMs !== undefined && ` in ${v.runtimeMs} ms`}
            {good && kind === 'run' && '. Submit to check it on every test.'}
          </span>
        )}
      </p>
      {v.message && (
        <pre className="overflow-x-auto font-mono text-[13px] whitespace-pre-wrap">{v.message}</pre>
      )}
      {v.growth && (
        <p className="text-soft">
          When the input doubled, your running time {times(v.growth.exponent)}. The best known
          approach{' '}
          {v.growth.target === 0
            ? 'barely changes'
            : `grows about ${(2 ** v.growth.target).toFixed(1)}×`}
          . {!v.growth.asExpected && 'There is a faster way to find.'}
        </p>
      )}
      {kind === 'submit' && v.failing && (
        <>
          <p className="text-soft">This is the smallest test that breaks your code.</p>
          <Case c={v.failing} />
        </>
      )}
      {kind === 'run' &&
        v.cases?.map((c, i) => (
          <details key={c.input} open={!c.ok || i === 0}>
            <summary className="py-1">
              Example {i + 1}:{' '}
              {c.ok ? (
                <span className="text-good">pass</span>
              ) : (
                <span className="text-bad">fail</span>
              )}
            </summary>
            <div className="pt-2">
              <Case c={c} />
            </div>
          </details>
        ))}
      {kind === 'run' &&
        v.failing &&
        (v.cases?.length ?? 0) < v.total &&
        !v.failing.got &&
        !v.failing.error && <Case c={v.failing} />}
    </div>
  );
}
