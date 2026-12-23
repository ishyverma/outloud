let ctx: AudioContext | undefined;

/** Short, quiet notes made on the spot, so there is nothing to download. */
function notes(list: [frequency: number, at: number][], length = 0.16) {
  if (localStorage.getItem('outloud:quiet')) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  for (const [frequency, at] of list) {
    const tone = ctx.createOscillator();
    const volume = ctx.createGain();
    const start = ctx.currentTime + at;
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.09, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
    tone.connect(volume).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + length);
  }
}
/** A small buzz, on phones that can. */
const buzz = (ms: number | number[]) => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(ms);
};
export const sounds = {
  /** Each right answer in a row sounds one step higher. */
  right: (combo = 1) => {
    const up = 2 ** (([0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, combo - 1)] ?? 0) / 12);
    buzz(12);
    notes([
      [660 * up, 0],
      [880 * up, 0.08],
    ]);
  },
  /** Something was picked up or put down. */
  tap: () => {
    buzz(5);
    notes([[520, 0]], 0.05);
  },
  drop: () => {
    buzz(8);
    notes([[196, 0]], 0.12);
  },
  /** A slip that doesn't end the round. */
  slip: () => {
    buzz([10, 40, 10]);
    notes([[210, 0]], 0.12);
  },
  chest: () =>
    notes(
      [392, 494, 587, 784, 988, 1175].map((hz, i) => [hz, i * 0.07]),
      0.4,
    ),
  wrong: () =>
    notes([
      [240, 0],
      [200, 0.1],
    ]),
  win: () =>
    notes(
      [
        [523, 0],
        [659, 0.09],
        [784, 0.18],
        [1047, 0.27],
      ],
      0.32,
    ),
};
