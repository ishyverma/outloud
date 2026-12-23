import { withoutMood } from '../moods';

/** Splits text that is still arriving into sentences that are ready to be spoken. */
export function takeSentences(buffer: string): { ready: string[]; rest: string } {
  const ready: string[] = [];
  let rest = buffer;
  for (;;) {
    const m = /^[\s\S]*?[.!?…]["')\]]?(?=\s)|^[^\n]*\S[^\n]*(?=\n)/.exec(rest);
    if (!m) return { ready, rest };
    ready.push(m[0].trim());
    rest = rest.slice(m[0].length);
  }
}

const FENCE = '```';

/** Takes a reply in pieces and hands back what to say, leaving out code blocks. */
export class SpokenReply {
  private text = '';
  private inCode = false;
  private started = false;

  push(part: string, last = false): string[] {
    this.text += part;
    const out: string[] = [];
    for (;;) {
      const at = this.text.indexOf(FENCE);
      if (at < 0) break;
      if (!this.inCode) out.push(...takeSentences(`${this.text.slice(0, at)}\n`).ready);
      this.text = this.text.slice(at + FENCE.length);
      this.inCode = !this.inCode;
    }
    if (!this.inCode) {
      const { ready, rest } = takeSentences(last ? `${this.text}\n` : this.text);
      out.push(...ready);
      this.text = rest;
      // The first words matter most, so they don't wait for the end of a long sentence.
      const clause = !this.started && !out.length && /^[\s\S]{24,}?[,;:](?=\s)/.exec(rest);
      if (clause) {
        out.push(clause[0]);
        this.text = rest.slice(clause[0].length);
      }
    }
    this.started = !last && (this.started || out.length > 0);
    if (last) {
      this.text = '';
      this.inCode = false;
    }
    return out.map(speakable).filter(Boolean);
  }
}

const POINTER = /\[L(\d+)(?:\s*[-–]\s*L?(\d+))?\]/g;

/** `[L4]` becomes "line 4", for reading and for speaking. */
export const readable = (text: string) =>
  withoutMood(text)
    .replace(POINTER, (_, a, b) => (b && b !== a ? `lines ${a} to ${b}` : `line ${a}`))
    // The end of a pointer that is still arriving.
    .replace(/\[L?\d*[-–]?L?\d*$/, '');

/** The lines a reply points at most recently. */
export function pointedLines(text: string): [from: number, to: number] | undefined {
  const last = [...text.matchAll(POINTER)].at(-1);
  if (!last) return;
  const from = Number(last[1]);
  return [from, Math.max(from, Number(last[2] ?? from))];
}

/** What a voice should say for text that was written for reading. */
export function speakable(text: string): string {
  return readable(text)
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\bO\(([^()]*(?:\([^()]*\))?[^()]*)\)/g, 'O of $1')
    .replace(/(\w)\[([^\]]+)\]/g, '$1 at $2')
    .replace(/²|\^2\b/g, ' squared')
    .replace(/³|\^3\b/g, ' cubed')
    .replace(/<=|≤/g, ' is at most ')
    .replace(/>=|≥/g, ' is at least ')
    .replace(/!=|≠/g, ' is not ')
    .replace(/==/g, ' equals ')
    .replace(/->|→/g, ' to ')
    .replace(/(\w)_(?=\w)/g, '$1 ')
    .replace(/[`*_#>|]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ([.,!?])/g, '$1')
    .trim();
}

/** People pause to think. These endings mean there is more to come. */
export function soundsUnfinished(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (/(\.\.\.|…|,|-|–)$/.test(t)) return true;
  return /\b(and|or|but|so|because|then|if|when|while|like|um|uh|hmm|the|a|an|to|of|for|with|is|i|my|we|that|which|maybe|let me think|let me see)[.]?$/.test(
    t,
  );
}
