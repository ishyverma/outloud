import { mixer } from './sound/kit';
import { SCORE, type SoundName } from './sound/score';

let ctx: AudioContext | undefined;
/** When something else plays its own sound, the click under it stays silent. */
let lastPlayed = 0;

const quiet = () => Boolean(localStorage.getItem('outloud:quiet'));

function play(name: SoundName, n?: number) {
  lastPlayed = performance.now();
  if (quiet()) return;
  ctx ??= new AudioContext({ latencyHint: 'interactive' });
  // Browsers only let a page make a sound after someone has touched it.
  if (ctx.state === 'suspended') void ctx.resume();
  const score: (o: ReturnType<typeof mixer>, t: number, n?: number) => void = SCORE[name];
  score(mixer(ctx), ctx.currentTime + 0.012, n);
}
/** A small buzz, on phones that can. */
const buzz = (ms: number | number[]) => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(ms);
};

export const sounds = {
  /** Each right answer in a row sounds one step higher. */
  right: (run = 1) => {
    buzz([8, 40, 14]);
    play('right', run);
  },
  wrong: () => {
    buzz([28, 50, 28]);
    play('wrong');
  },
  /** A slip that doesn't end the round. */
  slip: () => {
    buzz([10, 40, 10]);
    play('slip');
  },
  tap: () => {
    buzz(5);
    play('tap');
  },
  press: () => {
    buzz(7);
    play('press');
  },
  drop: () => {
    buzz(12);
    play('drop');
  },
  flip: () => {
    buzz(6);
    play('flip');
  },
  open: () => play('open'),
  close: () => play('close'),
  start: () => play('start'),
  combo: () => {
    buzz([10, 30, 10, 30, 22]);
    play('combo');
  },
  win: () => {
    buzz([14, 60, 14, 60, 30]);
    play('win');
  },
  perfect: () => {
    buzz([14, 60, 14, 60, 50]);
    play('perfect');
  },
  notch: (step: number) => play('notch', step),
  full: () => {
    buzz(14);
    play('full');
  },
  leave: () => play('leave'),
  rattle: () => {
    buzz([8, 60, 8, 60, 8]);
    play('rattle');
  },
  chest: () => {
    buzz([30, 60, 12, 30, 12, 30, 12]);
    play('chest');
  },
  streak: (big: boolean) => {
    // A long pause, the leap, the landing, and the stamp at the end.
    buzz([0, 800, 20, 480, 60, 1840, 24]);
    play('streak', big ? 1 : 0);
  },
};

/** Gives every button on the page a quiet click, unless it made a sound of its own. */
export function clicks(): () => void {
  const on = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(
      '.btn, .key, .stop-disc, .tab-spot, .tile, .tilt-card, .link, .t-tab, .slab button',
    );
    if (!el || el.matches(':disabled')) return;
    const big = el.matches('.btn-pip, .btn-white, .tile, .tilt-card');
    // Whatever the button does runs first, and may have its own sound.
    queueMicrotask(() => {
      if (performance.now() - lastPlayed < 60) return;
      if (big) sounds.press();
      else sounds.tap();
    });
  };
  // After React's own handlers, which listen on the root inside the document.
  window.addEventListener('click', on);
  return () => window.removeEventListener('click', on);
}
