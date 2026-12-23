'use client';
import { useState } from 'react';

export function YourData({ signedIn }: { signedIn?: boolean }) {
  const [sure, setSure] = useState(false);
  return (
    <section className="mt-16">
      <h2 className="text-3xl">Your data</h2>
      <p className="mt-1 max-w-[62ch] text-soft">
        {signedIn
          ? 'Everything here belongs to you. Take a copy, or delete all of it.'
          : 'You are a guest in this browser. Clearing its cookies loses your progress, so sign in or download a copy if you want to keep it.'}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <a className="btn btn-quiet" href="/api/me" download>
          Download everything
        </a>
        <button
          type="button"
          className={`btn btn-quiet ${sure ? 'text-bad' : ''}`}
          onBlur={() => setSure(false)}
          onClick={async () => {
            if (!sure) return setSure(true);
            await fetch('/api/me', { method: 'DELETE' });
            for (const k of Object.keys(localStorage))
              if (k.startsWith('outloud:')) localStorage.removeItem(k);
            location.assign('/');
          }}
        >
          {sure ? 'Delete it all for good' : 'Delete everything'}
        </button>
      </div>
    </section>
  );
}
