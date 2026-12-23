'use client';
import { useEffect, useRef, useState } from 'react';
import type { Mood } from '@/lib/moods';
import { sounds } from '@/lib/sounds';
import { Pip } from './pip';

const REACTIONS: Mood[] = ['surprised', 'happy', 'curious', 'proud'];

/** Pip on the front page. Waves, then watches the pointer, and reacts to a poke. */
export function Greeter({ className = '' }: { className?: string }) {
  const [mood, setMood] = useState<Mood>('wave');
  const pokes = useRef(0);
  useEffect(() => {
    if (mood === 'calm') return;
    const t = setTimeout(() => setMood('calm'), mood === 'wave' ? 3600 : 1800);
    return () => clearTimeout(t);
  }, [mood]);
  return (
    <button
      type="button"
      aria-label="Say hi to Pip"
      className={`block rounded-full ${className}`}
      onClick={() => {
        sounds.right();
        setMood(REACTIONS[pokes.current++ % REACTIONS.length] as Mood);
      }}
    >
      <Pip mood={mood} className="size-full" />
    </button>
  );
}
