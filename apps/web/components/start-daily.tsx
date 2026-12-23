'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function StartDaily({ label }: { label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-white h-12 px-7 text-base"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await fetch('/api/daily', { method: 'POST' }).then((x) => x.json());
        router.push(`/problems/${r.slug}`);
      }}
    >
      {busy ? 'Starting the clock' : label}
    </button>
  );
}
