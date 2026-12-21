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

/** What a voice should say for text that was written for reading. */
export function speakable(text: string): string {
  return text
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/[`*_#>|]/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
