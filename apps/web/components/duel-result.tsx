'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { type GameMode, leagueOf, MODES } from '@/lib/game';
import { sounds } from '@/lib/sounds';
import { LeagueBadge, LeagueBar } from './league';
import { Pip } from './pip';
import { Avatar } from './player';
import { Review, type ReviewRow } from './review';
import { Share } from './share';
import { Confetti, Roll } from './win';

interface Side {
  name: string;
  image?: string | null;
  bot?: boolean;
  score: number;
  rating: number;
  ratingAfter?: number | null;
}

export function DuelResult({
  mode,
  result,
  me,
  them,
  scores,
  review = [],
}: {
  mode: GameMode;
  result: 'win' | 'loss' | 'draw';
  me: Side;
  them?: Side;
  /** Pattern duels show the scores. */
  scores?: [number, number];
  review?: ReviewRow[];
}) {
  useEffect(() => {
    (result === 'win' ? sounds.win : result === 'loss' ? sounds.wrong : sounds.right)();
  }, [result]);
  const after = me.ratingAfter ?? me.rating;
  const change = after - me.rating;
  const before = leagueOf(me.rating);
  const now = leagueOf(after);
  const promoted = now.level > before.level;
  return (
    <section className="arrive mx-auto grid max-w-2xl gap-5" aria-live="polite">
      {result === 'win' && <Confetti />}
      <div className="poster relative h-64 overflow-hidden rounded-[2rem] text-white">
        <div className="absolute top-7 left-7 z-10">
          <p className="text-lg font-medium text-white/85">{MODES[mode].name}</p>
          <h1 className="mt-1 text-[clamp(2.8rem,8vw,4.5rem)] leading-[0.88] font-extrabold tracking-[-0.035em]">
            {result === 'win' ? 'You won!' : result === 'draw' ? 'A draw' : 'Good game'}
          </h1>
          {scores && (
            <p className="mt-3 font-display text-3xl font-bold tabular-nums">
              {scores[0]} <span className="text-white/60">to</span> {scores[1]}
            </p>
          )}
        </div>
        <Pip
          mood={result === 'win' ? 'proud' : result === 'draw' ? 'happy' : 'caring'}
          className="absolute! -right-6 -bottom-20 size-80"
        />
      </div>
      <div className="grid gap-5 rounded-[1.75rem] border border-line p-6 sm:grid-cols-2">
        <div>
          <p className="text-soft">Your rating</p>
          <p className="mt-1 flex items-baseline gap-3 font-display text-5xl font-extrabold tracking-[-0.03em]">
            <Roll value={after} />
            <span
              className={`text-2xl ${change > 0 ? 'text-good' : change < 0 ? 'text-bad' : 'text-soft'}`}
            >
              {change > 0 ? `+${change}` : change === 0 ? '±0' : change}
            </span>
          </p>
          {promoted && (
            <p className="arrive mt-2 flex items-center gap-2 font-semibold">
              <LeagueBadge name={now.name} className="size-6" /> Promoted to {now.name}
            </p>
          )}
        </div>
        <LeagueBar rating={after} className="self-end" />
      </div>
      {them && (
        <div className="flex items-center gap-3 px-1 text-soft">
          <Avatar
            name={them.name}
            image={them.image}
            bot={them.bot}
            className="size-8 text-[12px]"
          />
          <span>
            Against {them.name}
            {them.bot ? ', a computer player' : ''}, rated {them.rating}
          </span>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Link href={`/play/${mode}`} className="btn btn-pip h-12 rounded-full px-7 text-base">
          Play again
        </Link>
        <Link href="/play" className="btn btn-quiet h-12 rounded-full px-6 text-base">
          Back to games
        </Link>
        <Share
          label="Share"
          path={`/play/${mode}`}
          text={`${result === 'win' ? 'I won' : 'I just played'} a ${MODES[mode].name.toLowerCase()}${scores ? `, ${scores[0]} to ${scores[1]}` : ''}. Play me:`}
        />
      </div>
      <Review rows={review} them={them?.name} />
    </section>
  );
}
