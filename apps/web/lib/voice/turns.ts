/** One frame of sound is 512 samples at 16 kHz, which is 32 ms. */
export const FRAME = 512;
const PER_SECOND = 16_000 / FRAME;
const frames = (seconds: number) => Math.round(seconds * PER_SECOND);

// Long enough to keep the first words of an interruption, which takes a moment to recognise.
const BEFORE = frames(1.2);
const PAUSE = frames(0.55);
const LONG_PAUSE = frames(1.9);
const CAPTION_EVERY = frames(0.8);
const LONGEST = frames(26);

export type TurnEvent = 'start' | 'caption' | 'pause' | 'end' | 'cut';

/**
 * Decides when somebody starts, pauses and stops talking, from how likely
 * each frame is to be speech. It knows nothing about words.
 */
export class TurnTaker {
  /** While the tutor talks, more is needed to count as an interruption than a cough. */
  tutorTalking = false;
  talking = false;
  private sound: Float32Array[] = [];
  private hot = 0;
  private quiet = 0;

  push(frame: Float32Array, speech: number): TurnEvent | undefined {
    this.sound.push(frame);
    if (!this.talking) {
      if (this.sound.length > BEFORE) this.sound.shift();
      this.hot =
        speech > (this.tutorTalking ? 0.65 : 0.5) ? this.hot + 1 : Math.max(0, this.hot - 1);
      if (this.hot < (this.tutorTalking ? 7 : 4)) return;
      this.talking = true;
      this.quiet = 0;
      return 'start';
    }
    this.quiet = speech > 0.35 ? 0 : this.quiet + 1;
    if (this.quiet === PAUSE) return 'pause';
    if (this.quiet >= LONG_PAUSE) return 'end';
    if (this.sound.length >= LONGEST) return 'cut';
    if (!this.quiet && this.sound.length % CAPTION_EVERY === 0) return 'caption';
  }

  /** Everything heard in this turn so far. */
  audio(): Float32Array {
    const all = new Float32Array(this.sound.length * FRAME);
    this.sound.forEach((f, i) => {
      all.set(f, i * FRAME);
    });
    return all;
  }

  /** Keeps the turn going but forgets the sound, for speech longer than the model can take. */
  cut() {
    this.sound = [];
  }

  reset() {
    this.sound = [];
    this.hot = 0;
    this.quiet = 0;
    this.talking = false;
  }
}
