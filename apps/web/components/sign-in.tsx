'use client';
import { createAuthClient } from 'better-auth/react';
import { useState } from 'react';

const client = createAuthClient();

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] shrink-0">
      <path
        fill="#4285F4"
        d="M22.560 12.250c0-.780-.070-1.530-.200-2.250H12v4.260h5.920c-.260 1.370-1.040 2.530-2.210 3.310v2.770h3.570c2.080-1.920 3.280-4.740 3.280-8.090z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.970 0 5.460-.980 7.280-2.660l-3.570-2.770c-.980.660-2.230 1.060-3.710 1.060-2.860 0-5.290-1.930-6.160-4.530H2.180v2.840C3.990 20.530 7.700 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.840 14.090c-.220-.660-.350-1.360-.350-2.090s.130-1.430.350-2.090V7.070H2.180C1.430 8.550 1 10.220 1 12s.430 3.450 1.180 4.930l2.850-2.220.810-.620z"
      />
      <path
        fill="#EA4335"
        d="M12 5.380c1.620 0 3.060.560 4.210 1.640l3.150-3.150C17.450 2.090 14.970 1 12 1 7.700 1 3.990 3.470 2.180 7.070l3.660 2.840c.870-2.600 3.300-4.530 6.160-4.530z"
      />
    </svg>
  );
}

/** Google's own button style: white, its four-colour mark, "Continue with Google". */
export function SignIn({
  ready,
  to = '/you',
  className = '',
}: {
  ready: boolean;
  to?: string;
  className?: string;
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'off' | 'failed'>('idle');
  return (
    <span className="inline-grid gap-2">
      <button
        type="button"
        disabled={state === 'busy'}
        className={`btn h-11 rounded-full border border-line bg-white px-5 font-medium text-[#1f1f1f] shadow-[0_1px_2px_rgb(0_0_0/0.08)] ${className}`}
        onClick={async () => {
          if (!ready) return setState('off');
          setState('busy');
          const out = await client.signIn
            .social({ provider: 'google', callbackURL: to })
            .catch(() => undefined);
          if (!out || out.error) setState('failed');
        }}
      >
        <GoogleMark />
        {state === 'busy' ? 'Opening Google' : 'Continue with Google'}
      </button>
      {state === 'off' && (
        <span role="alert" className="max-w-[34ch] text-[13px] text-soft">
          Google sign-in isn't set up on this server yet. You can still play: your progress is kept
          in this browser.
        </span>
      )}
      {state === 'failed' && (
        <span role="alert" className="text-[13px] text-bad">
          Google didn't answer. Try again.
        </span>
      )}
    </span>
  );
}

export async function signOut() {
  await client.signOut();
  location.assign('/');
}
