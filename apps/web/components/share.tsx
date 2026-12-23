'use client';
import { useState } from 'react';

/** Opens the phone's own share sheet, or copies the link where there isn't one. */
export function Share({
  text,
  path,
  label,
  className = 'btn-quiet',
}: {
  text: string;
  path: string;
  label: string;
  className?: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  return (
    <button
      type="button"
      className={`btn h-12 rounded-full px-6 text-base ${className}`}
      onClick={async () => {
        const url = `${location.origin}${path}`;
        try {
          if (navigator.share && matchMedia('(pointer: coarse)').matches) {
            await navigator.share({ text, url });
            return;
          }
          await navigator.clipboard.writeText(`${text} ${url}`);
          setState('copied');
        } catch (e) {
          // Closing the share sheet is not a failure.
          if ((e as Error).name === 'AbortError') return;
          setState('failed');
        }
        setTimeout(() => setState('idle'), 2000);
      }}
    >
      <span aria-live="polite">
        {state === 'copied' ? 'Link copied' : state === 'failed' ? "Couldn't copy" : label}
      </span>
    </button>
  );
}
