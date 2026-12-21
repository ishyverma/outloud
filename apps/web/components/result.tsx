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
    <dl className="grid gap-x-4 gap-y-2 text-[15px] sm:grid-cols-[6.5rem_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-soft">{k}</dt>
          <dd className="font-mono text-sm break-words whitespace-pre-wrap">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Result({ verdict: v, kind }: { verdict: Verdict; kind: 'run' | 'submit' }) {
  const good = v.status === 'accepted';
  return (
    <div className="grid gap-4 p-4">
      <div
        className={`rounded-lg px-4 py-3 ${good ? 'bg-pass-wash text-pass' : 'bg-fail-wash text-fail'}`}
      >
        <p className="text-lg font-semibold">
          {good && kind === 'run' ? 'The examples pass' : TITLE[v.status]}
        </p>
        {v.total > 0 && v.status !== 'compile-error' && (
          <p>
            {v.passed} of {v.total} tests passed
            {good && v.runtimeMs !== undefined && ` in ${v.runtimeMs} ms`}
            {good && kind === 'run' && '. Submit to check it on every test.'}
          </p>
        )}
      </div>
      {v.message && (
        <pre className="overflow-x-auto font-mono text-sm whitespace-pre-wrap">{v.message}</pre>
      )}
      {v.growth && (
        <p>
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
            <summary className="py-1 font-medium">
              Example {i + 1}:{' '}
              {c.ok ? (
                <span className="text-pass">pass</span>
              ) : (
                <span className="text-fail">fail</span>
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
