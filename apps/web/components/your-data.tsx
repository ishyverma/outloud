'use client';
import { useState } from 'react';

export function YourData() {
  const [sure, setSure] = useState(false);
  return (
    <section className="mt-14">
      <h2 className="text-2xl">Your data</h2>
      <p className="mt-2 max-w-[62ch] text-soft">
        You are a guest in this browser. Clearing its cookies loses your progress, so download a
        copy if you want to keep it.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a className="btn btn-plain" href="/api/me" download>
          Download everything
        </a>
        <button
          type="button"
          className={`btn ${sure ? 'bg-fail text-white' : 'btn-plain'}`}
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
