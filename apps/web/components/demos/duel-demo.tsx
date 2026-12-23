'use client';
// Each part straight from its file, so only the styles this scene uses are loaded.
import type { Act } from '../stageshow/act';
import { Button } from '../stageshow/controls/Button';
import { Roll } from '../stageshow/motion/Roll';
import { Avatar } from '../stageshow/parts/Avatar';
import { Card } from '../stageshow/parts/Card';
import { Stage } from '../stageshow/stage';
import { Bar, Window } from '../stageshow/window';
import './duel-demo.css';

// The front page's hero: the last seconds of a pattern duel, won by one answer.

type S = {
  q: 0 | 1;
  picked: number | null;
  me: number;
  them: number;
  left: number;
  result: boolean;
  rating: number;
};

const QUESTIONS = [
  {
    text: 'Return the longest run of days in a row with at most k rainy days.',
    options: ['Sliding window', 'Heaps', 'Backtracking', 'Tries'],
    answer: 0,
  },
  {
    text: 'Find the cheapest train route that changes lines at most k times.',
    options: ['Two pointers', 'Graphs', 'Stack', 'Tries'],
    answer: 1,
  },
] as const;

const initial: S = { q: 0, picked: null, me: 6, them: 6, left: 9, result: false, rating: 1282 };
const POSTER: S = { q: 1, picked: 1, me: 8, them: 7, left: 0, result: true, rating: 1300 };

async function tick(a: Act<S>, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    await a.wait(1000);
    await a.set((s) => ({ left: Math.max(0, s.left - 1) }));
  }
}

const REST = { wide: { x: 470, y: 410 }, compact: { x: 290, y: 320 } };

async function script(a: Act<S>) {
  const rest = REST[a.layout];
  await a.wait(500);
  // The first answer, and the score that follows it
  void a.move({ at: 'q0-0', x: 0.82, y: 0.62 });
  await tick(a, 1);
  await a.click({ at: 'q0-0', x: 0.82, y: 0.62 });
  await a.set({ picked: 0 });
  await a.wait(250);
  await a.set({ me: 7 });
  // The opponent keeps up
  await tick(a, 1);
  await a.set({ them: 7 });
  await a.wait(400);
  // The next question slides in
  await a.set({ q: 1, picked: null });
  void a.move({ at: 'q1-1', x: 0.82, y: 0.62 });
  await tick(a, 2);
  await a.click({ at: 'q1-1', x: 0.82, y: 0.62 });
  await a.set({ picked: 1 });
  await a.wait(250);
  await a.set({ me: 8 });
  // The clock runs out, and the result lands
  await tick(a, 5);
  a.mark('result');
  await a.set({ result: true });
  await a.wait(700);
  await a.set({ rating: 1300 });
  await a.wait(2600);
  // Play again: the cause of the reset. The card leaves before the duel resets under it.
  const again = { at: 'again', x: 0.86, y: 0.62 };
  await a.move(again);
  await a.wait(300);
  await a.click(again);
  await a.set({ result: false });
  await a.wait(420);
  await a.set({ ...initial });
  await a.move(rest);
  await a.wait(500);
}

function Duel({ s, compact }: { s: S; compact: boolean }) {
  return (
    <div className="dd-app">
      <div className="dd-score">
        <span className="dd-player">
          <Avatar name="Asha" size={compact ? 28 : 32} tone="accent" />
          <span className="dd-who">
            <span className="dd-name">You</span>
            <span className="dd-rating">1282</span>
          </span>
          <span className="dd-points">
            <Roll>{String(s.me)}</Roll>
          </span>
        </span>
        <span className="dd-clock" data-late={s.left <= 3 || undefined}>
          0:0<Roll>{String(s.left)}</Roll>
        </span>
        <span className="dd-player dd-player--them">
          <span className="dd-points">
            <Roll>{String(s.them)}</Roll>
          </span>
          <span className="dd-who">
            <span className="dd-name">Rohan</span>
            <span className="dd-rating">1290</span>
          </span>
          <Avatar name="Rohan" size={compact ? 28 : 32} />
        </span>
      </div>
      <Card className="dd-question" pad="large" gap={6}>
        <span className="dd-label">
          Question <Roll>{String(7 + s.q)}</Roll>
        </span>
        {/* Both questions stay mounted, so one leaves as the next arrives. */}
        <span className="dd-stack">
          {QUESTIONS.map((q, n) => (
            <span key={q.text} className="dd-text" data-on={s.q === n || undefined}>
              {q.text}
            </span>
          ))}
        </span>
      </Card>
      <div className="dd-stack">
        {QUESTIONS.map((q, n) => (
          <div key={q.text} className="dd-options" data-on={s.q === n || undefined}>
            {q.options.map((o, i) => (
              <span
                key={o}
                data-target={`q${n}-${i}`}
                data-cursor="pointer"
                className="dd-option"
                data-state={
                  s.q === n && s.picked === i ? (i === q.answer ? 'right' : 'wrong') : undefined
                }
              >
                <span className="dd-key">{i + 1}</span>
                {o}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Result({ s }: { s: S }) {
  const gold = s.rating >= 1300;
  return (
    <Card className="dd-result" data-show={s.result || undefined} pad="large" gap={10}>
      <span className="dd-result-head">You won, 8 to 7</span>
      <span className="dd-result-rating">
        <Roll>{String(s.rating)}</Roll>
        <span className="dd-up">+18</span>
      </span>
      <span className="dd-league" data-gold={gold || undefined}>
        <span className="dd-shield" aria-hidden="true" />
        <span className="dd-stack">
          <span className="dd-swap" data-on={!gold || undefined}>
            Silver
          </span>
          <span className="dd-swap" data-on={gold || undefined}>
            Promoted to Gold
          </span>
        </span>
      </span>
      <Button variant="primary" data-target="again" className="dd-again">
        Play again
      </Button>
    </Card>
  );
}

export function DuelDemo() {
  return (
    <Stage
      width={720}
      height={440}
      compact={{ below: 600, width: 358, height: 336 }}
      initial={initial}
      poster={POSTER}
      script={script}
      cursor={{ at: REST, ripple: true }}
      accent="#2f62ff"
      greys="cool"
      className="dd"
    >
      {(s, _rect, layout) => (
        <>
          <Window url="outloud.dev/duel" urlShape="pill" className="dd-window">
            <div className="dd-body">
              <Duel s={s} compact={layout === 'compact'} />
              <div className="dd-list" aria-hidden="true">
                {[52, 70, 44, 61, 38, 66, 49, 57].map((w, i) => (
                  <span key={w} className="dd-list-row">
                    <span className="dd-dot" data-done={i < 7 + s.q || undefined} />
                    <Bar w={w} h={6} tone={2} />
                  </span>
                ))}
              </div>
            </div>
          </Window>
          <Result s={s} />
        </>
      )}
    </Stage>
  );
}
