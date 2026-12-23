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
export const sounds = {
  right: () =>
    notes([
      [660, 0],
      [880, 0.08],
    ]),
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
