import { LEAGUES, type League, leagueOf } from '@/lib/game';

const METAL: Record<League['name'], [string, string]> = {
  Bronze: ['#e7a373', '#a85f32'],
  Silver: ['#e6ebf4', '#8d99ad'],
  Gold: ['#ffd96b', '#c98a12'],
  Platinum: ['#a8f0e6', '#2f9c90'],
  Diamond: ['#b9d1ff', '#3d6af2'],
  Master: ['#ffb3c7', '#c2295a'],
};

/** A shield in the league's metal. */
export function LeagueBadge({
  name,
  className = 'size-8',
}: {
  name: League['name'];
  className?: string;
}) {
  const [light, dark] = METAL[name];
  const id = `lg-${name}`;
  const level = LEAGUES.findIndex((l) => l.name === name);
  return (
    <svg viewBox="0 0 32 36" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <path
        d="M16 1.500 29 6v11.500c0 8-5.500 13.500-13 17-7.500-3.500-13-9-13-17V6z"
        fill={`url(#${id})`}
      />
      <path
        d="M16 5 25.500 8.300v9.200c0 5.800-3.800 10-9.500 12.900-5.700-2.900-9.500-7.100-9.500-12.900V8.300z"
        fill="none"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="1.500"
      />
      {Array.from({ length: Math.min(3, level + 1) }, (_, i) => (
        <circle key={i} cx={16 + (i - Math.min(2, level) / 2) * 5} cy="18" r="1.900" fill="#fff" />
      ))}
    </svg>
  );
}

/** League, rating and how far to the next league. */
export function LeagueBar({ rating, className = '' }: { rating: number; className?: string }) {
  const l = leagueOf(rating);
  return (
    <div className={className}>
      <div className="flex items-center gap-2.5">
        <LeagueBadge name={l.name} className="size-7" />
        <span className="font-semibold">{l.name}</span>
        <span className="ml-auto text-soft tabular-nums">
          {l.next ? `${l.next.from - rating} to ${l.next.name}` : 'Top league'}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-raised">
        <div
          className="h-full rounded-full bg-pip transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(4, l.progress * 100)}%` }}
        />
      </div>
    </div>
  );
}
