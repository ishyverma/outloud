import type { TutorMood } from '../moods';

/** Says sentences one after another in the server's natural voice, or the browser's own if that fails. */
export class Speaker {
  private ctx: AudioContext | undefined;
  private meter: AnalyserNode | undefined;
  private wave = new Float32Array(512);
  private tail: Promise<void> = Promise.resolve();
  private stop = new AbortController();
  private left = 0;
  private held = false;
  private readonly onChange: (talking: boolean) => void;
  private readonly onBlocked: (blocked: boolean) => void;

  constructor(onChange: (talking: boolean) => void, onBlocked: (blocked: boolean) => void) {
    this.onChange = onChange;
    this.onBlocked = onBlocked;
  }

  /** Call from a click or key press when possible. Browsers keep sound off until then. */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.meter = this.ctx.createAnalyser();
      this.meter.fftSize = 512;
      this.meter.connect(this.ctx.destination);
    }
    if (!this.held) void this.ctx.resume().then(() => this.onBlocked(false));
    return this.ctx;
  }

  say(text: string, mood: TutorMood = 'calm') {
    const { signal } = this.stop;
    const ctx = this.unlock();
    // Asked for now, so it is ready by the time the sentence before it ends.
    const clip = fetch('/api/speech', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 600), mood }),
      signal,
    })
      .then((r) => (r.ok ? r.arrayBuffer() : undefined))
      .then((b) => b && ctx.decodeAudioData(b))
      .catch(() => undefined);
    this.left++;
    this.tail = this.tail.then(async () => {
      const sound = await clip;
      if (!signal.aborted) {
        if (ctx.state === 'suspended' && !this.held) this.onBlocked(true);
        this.onChange(true);
        await (sound ? this.play(ctx, sound, signal) : this.browserVoice(text, signal));
      }
      if (signal.aborted) return;
      this.left--;
      if (!this.left) this.onChange(false);
    });
  }

  private play(ctx: AudioContext, sound: AudioBuffer, signal: AbortSignal) {
    return new Promise<void>((done) => {
      const source = ctx.createBufferSource();
      source.buffer = sound;
      source.connect(this.meter as AnalyserNode);
      source.onended = () => done();
      signal.addEventListener('abort', () => {
        source.onended = null;
        source.stop();
        done();
      });
      source.start();
    });
  }

  private browserVoice(text: string, signal: AbortSignal) {
    return new Promise<void>((done) => {
      const words = new SpeechSynthesisUtterance(text);
      words.lang = 'en-US';
      words.onend = words.onerror = () => done();
      signal.addEventListener('abort', () => {
        speechSynthesis.cancel();
        done();
      });
      speechSynthesis.speak(words);
    });
  }

  /** Waits while we find out whether a sound was a real interruption. */
  hold() {
    this.held = true;
    void this.ctx?.suspend();
    speechSynthesis.pause();
  }
  release() {
    this.held = false;
    void this.ctx?.resume();
    speechSynthesis.resume();
  }

  hush() {
    this.stop.abort();
    this.stop = new AbortController();
    this.tail = Promise.resolve();
    this.left = 0;
    this.release();
    this.onChange(false);
  }

  /** How loud the voice is right now, from 0 to about 0.3. */
  level() {
    if (!this.meter || !this.left) return 0;
    this.meter.getFloatTimeDomainData(this.wave);
    return Math.sqrt(this.wave.reduce((s, x) => s + x * x, 0) / this.wave.length);
  }

  close() {
    this.hush();
    void this.ctx?.close();
    this.ctx = undefined;
  }
}
