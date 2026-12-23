'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** The name on leaderboards, edited in place. */
export function NameField({ name }: { name: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'bad'>('idle');
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState('busy');
        const r = await fetch('/api/me', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: value }),
        });
        setState(r.ok ? 'saved' : 'bad');
        if (r.ok) router.refresh();
      }}
    >
      <input
        aria-label="Your name on leaderboards"
        value={value}
        maxLength={24}
        onChange={(e) => {
          setValue(e.target.value);
          setState('idle');
        }}
        className={`field h-10 w-56 ${state === 'bad' ? 'shake border-bad' : ''}`}
      />
      <button
        type="submit"
        className="btn btn-quiet h-10"
        disabled={state === 'busy' || value === name}
      >
        {state === 'saved' ? 'Saved' : 'Save'}
      </button>
      {state === 'bad' && (
        <span role="alert" className="text-[13px] text-bad">
          2 to 24 letters, numbers or spaces
        </span>
      )}
    </form>
  );
}

export function SignOut() {
  return (
    <button
      type="button"
      className="link"
      onClick={async () => {
        const { signOut } = await import('./sign-in');
        await signOut();
      }}
    >
      Sign out
    </button>
  );
}
