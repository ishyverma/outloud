'use client';
import { Avatar } from './player';
import { Roll } from './win';

export interface Seat {
  name: string;
  image?: string | null;
  bot?: boolean;
  rating: number;
  score: number;
}

/** Two players and the time between them. */
export function Scoreboard({
  me,
  them,
  left,
  total,
}: {
  me: Seat;
  them?: Seat;
  left: number;
  total: number;
}) {
  const secs = Math.max(0, Math.ceil(left / 1000));
  const late = secs <= 10;
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-[1.75rem] border border-line bg-panel p-3 sm:gap-6 sm:p-4">
      <Player seat={me} you />
      <div className="grid justify-items-center">
        <span
          className={`font-display text-3xl font-extrabold tabular-nums sm:text-4xl ${late ? 'text-bad' : ''}`}
          role="timer"
        >
          {secs >= 60 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : secs}
        </span>
        <span className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-raised">
          <span
            className="block h-full origin-left rounded-full bg-pip"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / total))})` }}
          />
        </span>
      </div>
      {them ? (
        <Player seat={them} />
      ) : (
        <span className="justify-self-end pr-3 text-soft">Waiting</span>
      )}
    </div>
  );
}

function Player({ seat, you }: { seat: Seat; you?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 ${you ? '' : 'flex-row-reverse text-right'}`}>
      <Avatar
        name={seat.name}
        image={seat.image}
        bot={seat.bot}
        className="size-11 text-[13px] max-sm:size-9"
      />
      <div className="min-w-0">
        <p className="truncate font-semibold max-sm:text-[14px]">{you ? 'You' : seat.name}</p>
        <p className="text-[13px] text-soft tabular-nums">{seat.rating}</p>
      </div>
      <span
        key={seat.score}
        className="score-pop font-display text-4xl font-extrabold tabular-nums max-sm:text-3xl"
      >
        <span className="sr-only">{you ? 'Your score' : `${seat.name}'s score`} </span>
        <Roll value={seat.score} />
      </span>
    </div>
  );
}
