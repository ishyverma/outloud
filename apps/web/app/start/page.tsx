import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { Shower } from '@/components/pieces';
import { Pip } from '@/components/pip';

export const metadata: Metadata = { title: 'Where do you want to start?' };

const WAYS = [
  ['/games/mix', 'I want to play', 'Eight little games in a row. No account, no clock.'],
  ['/learn', "I'm new to this", 'Pip takes you through it, one problem at a time.'],
  ['/interview', 'I have an interview', 'Practise out loud, with a report at the end.'],
] as const;

/** The first screen for someone who arrives from a video or a friend. */
export default function Start() {
  return (
    <main className="mx-3 mb-6 grid min-h-[calc(100svh-5rem)] grid-rows-[minmax(15rem,1fr)_auto] overflow-hidden rounded-[2.25rem] sm:mx-5 lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <div className="relative overflow-hidden bg-pip">
        <Shower
          pieces={[
            ['stack', 10, 14, 4.4, -12],
            ['coin', 77, 12, 3.6, 14],
            ['tree', 84, 40, 4.2, 8],
            ['hash', 8, 50, 3.8, -14],
            ['star', 29, 8, 2.6, 10],
            ['braces', 60, 6, 3.4, 10],
            ['bubble', 80, 70, 3.6, 12],
            ['bolt', 23, 30, 2.8, -10],
            ['window', 11, 76, 4.4, 8],
          ]}
        />
        <Pip
          mood="wave"
          className="absolute! bottom-0 left-1/2 size-60 -translate-x-1/2 sm:size-80 lg:bottom-[14%] lg:left-[46%] lg:size-[26rem]"
        />
      </div>
      <div className="hill relative grid content-center bg-bg px-6 pt-8 pb-7 sm:px-12 lg:py-12">
        <h1 className="rise text-[clamp(2.5rem,5vw,4.2rem)] leading-[0.9] font-extrabold tracking-[-0.04em]">
          Hi, I'm Pip.
          <br />
          Where do we start?
        </h1>
        <ul className="mt-6 grid gap-2.5">
          {WAYS.map(([href, name, about], i) => (
            <li key={href} className="rise" style={{ ['--i' as string]: i + 1 }}>
              <Link
                href={href}
                className={`tile flex items-center gap-4 px-5 py-4 ${i ? 'border border-line' : 'bg-sky text-ink'}`}
              >
                <span className="flex-1">
                  <span className="block font-display text-xl font-bold tracking-[-0.02em]">
                    {name}
                  </span>
                  <span className={i ? 'text-soft' : 'opacity-80'}>{about}</span>
                </span>
                <Arrow className="size-5 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="rise mt-5 text-[14px] text-soft [--i:4]">
          Free, and no account needed. Sign in later if you want to keep your progress.
        </p>
      </div>
    </main>
  );
}
