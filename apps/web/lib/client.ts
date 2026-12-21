import type { Language } from '@outloud/problems/shared';

async function send(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }).catch((e) => {
    if (signal?.aborted) throw e;
    throw new Error("Can't reach the server. Check your connection and try again.");
  });
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: undefined }));
    throw new Error(error ?? 'Something broke on our side. Try again.');
  }
  return res;
}

export const post = async <T>(url: string, body: unknown): Promise<T> =>
  (await send(url, body)).json();

export async function* stream(url: string, body: unknown, signal: AbortSignal) {
  const res = await send(url, body, signal);
  if (!res.body) return;
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    yield value;
  }
}

/** Drafts live in the browser. Interviews keep theirs apart from practice. */
export const draftKey = (scope: string, slug: string, language: Language) =>
  `outloud:draft:${scope}:${slug}:${language}`;
const lastKey = (scope: string, slug: string) => `outloud:last:${scope}:${slug}`;

export function saveDraft(scope: string, slug: string, language: Language, source: string) {
  localStorage.setItem(draftKey(scope, slug, language), source);
  localStorage.setItem(lastKey(scope, slug), language);
}

/** The latest code for every problem in an interview. */
export function finalAnswers(interviewId: string) {
  const prefix = `outloud:last:${interviewId}:`;
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .map((k) => {
      const problemSlug = k.slice(prefix.length);
      const language = localStorage.getItem(k) as Language;
      return {
        problemSlug,
        language,
        source: localStorage.getItem(draftKey(interviewId, problemSlug, language)) ?? '',
      };
    });
}
