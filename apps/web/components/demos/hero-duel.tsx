'use client';
import dynamic from 'next/dynamic';

/** The kit only draws in the browser, so the page never waits on it. */
export const HeroDuel = dynamic(() => import('./duel-demo').then((m) => m.DuelDemo), {
  ssr: false,
  loading: () => <div className="aspect-[720/440] w-full" />,
});
