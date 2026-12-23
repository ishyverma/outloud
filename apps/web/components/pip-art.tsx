import { FACES, type Mood } from '@/lib/moods';
import { BODY, MASK, type Pose, pose, STILL } from '@/lib/pip';

const LINE = '#1c3390';
const INK = '#0b1140';

/**
 * Pip as plain SVG. It has no size of its own, so it is as sharp on a phone icon
 * as on a billboard. Moving parts carry a `data-p` name for the animation.
 */
export function PipArt({
  id,
  mood = 'calm',
  glasses,
  mic,
  className,
  title,
  at,
}: {
  /** Keeps the gradients of two Pips on one page apart. */
  id: string;
  mood?: Mood;
  glasses?: boolean;
  mic?: boolean;
  className?: string;
  title?: string;
  /** An exact pose, for one frame of a film. */
  at?: Pose;
}) {
  const p: Pose = at ?? pose(FACES[mood], STILL);
  const u = (name: string) => `url(#${id}-${name})`;
  const edge = { stroke: LINE, strokeWidth: 1.7, strokeLinejoin: 'round' as const };
  const arm = (side: 0 | 1) => (
    <g data-p={`arm-${side}`} transform={p.arms[side]}>
      {mic && side === 0 && (
        <g transform="translate(0 56)">
          <g data-p="mic" transform={p.mic}>
            <path d="M-6 -4L-4 40Q0 44 4 40L6 -4Z" fill="#16206b" {...edge} />
            <circle cy="-22" r="20" fill={u('ball')} {...edge} />
            <path
              d="M-18 -29Q0 -22 18 -29M-19 -17Q0 -10 19 -17M-8 -40Q-3 -22 -8 -4M8 -40Q3 -22 8 -4"
              fill="none"
              stroke={LINE}
              strokeOpacity=".45"
              strokeWidth="1.4"
            />
            <rect x="-10" y="-5" width="20" height="7" rx="3.5" fill="#4d7dff" {...edge} />
          </g>
        </g>
      )}
      <path
        d="M0 -12C15 -12 22 8 21 30C20 54 12 68 0 68C-12 68 -20 54 -21 30C-22 8 -15 -12 0 -12Z"
        fill={u('arm')}
        {...edge}
      />
      <path
        d="M-7 55Q-8 61 -6 65M0 56V66M7 55Q8 61 6 65"
        fill="none"
        stroke={LINE}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </g>
  );
  return (
    // Only decoration unless someone gives it a title.
    // biome-ignore lint/a11y/noSvgWithoutTitle: the title is right below
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`${id}-coat`} x1=".04" y1=".2" x2="1" y2=".72">
          <stop stopColor="#b3ccff" />
          <stop offset=".45" stopColor="#7ba4ff" />
          <stop offset="1" stopColor="#2f62ff" />
        </linearGradient>
        <linearGradient id={`${id}-crown`} x1=".5" y1="0" x2=".5" y2="1">
          <stop stopColor="#3f74ff" stopOpacity=".85" />
          <stop offset=".36" stopColor="#5d8cff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-mask`} x1=".2" y1="0" x2=".7" y2="1">
          <stop stopColor="#dfe9ff" />
          <stop offset="1" stopColor="#b4ccff" />
        </linearGradient>
        <linearGradient id={`${id}-ear`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#c3d6ff" />
          <stop offset="1" stopColor="#5c8bff" />
        </linearGradient>
        <linearGradient id={`${id}-inner`} x1=".2" y1="0" x2=".8" y2="1">
          <stop stopColor="#2450e6" />
          <stop offset="1" stopColor="#7fa6ff" />
        </linearGradient>
        <linearGradient id={`${id}-arm`} x1=".2" y1="0" x2=".7" y2="1">
          <stop stopColor="#5b8bff" />
          <stop offset="1" stopColor="#c0d4ff" />
        </linearGradient>
        <linearGradient id={`${id}-boot`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#1f49dc" />
          <stop offset="1" stopColor="#6c98ff" />
        </linearGradient>
        <radialGradient id={`${id}-iris`} cx=".36" cy=".3" r=".85">
          <stop stopColor="#2b36b8" />
          <stop offset=".42" stopColor="#111653" />
          <stop offset="1" stopColor="#070a26" />
        </radialGradient>
        <linearGradient id={`${id}-ball`} x1=".1" y1="0" x2=".9" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#9dbbff" />
        </linearGradient>
        <clipPath id={`${id}-lips`}>
          <path data-p="inside" d={p.mouthOpen} />
        </clipPath>
        <clipPath id={`${id}-eye`}>
          <ellipse rx="37" ry="40" />
        </clipPath>
      </defs>

      <ellipse data-p="shadow" cx="200" cy="353" rx={p.shadow} ry="7" fill={INK} opacity=".16" />
      <g data-p="all" transform={p.all}>
        <path d="M-74 88L-64 137Q-63 142 -57 142H-9Q-4 142 -4 137V96Z" fill={u('boot')} {...edge} />
        <path d="M74 88L64 137Q63 142 57 142H9Q4 142 4 137V96Z" fill={u('boot')} {...edge} />

        {([0, 1] as const).map((i) => (
          <g key={i} data-p={`ear-${i}`} transform={p.ears[i]}>
            <path d="M-34 22C-42 -8 -38 -58 0 -60C38 -58 42 -8 34 22Z" fill={u('ear')} {...edge} />
            <path
              d="M-20 20C-26 -4 -23 -40 0 -42C23 -40 26 -4 20 20Z"
              fill={u('inner')}
              {...edge}
              strokeOpacity=".5"
            />
          </g>
        ))}
        <path
          data-p="tuft"
          transform={p.tuft}
          d="M-20 10C-22 -8 -14 -20 -3 -26C-6 -16 -3 -12 1 -9C3 -20 10 -27 22 -27C15 -19 16 -8 18 10Z"
          fill={u('ear')}
          {...edge}
        />

        <path d={BODY} fill={u('coat')} {...edge} />
        <path d={BODY} fill={u('crown')} />

        {/* The chest: Pip's own sound bars, which move with the voice. */}
        <g transform="translate(0 84)" fill="#fff" opacity=".92">
          {([-13, 0, 13] as const).map((x, i) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <rect
                data-p={`bar-${i}`}
                transform={p.bars[i]}
                x="-3.5"
                y="-12"
                width="7"
                height="24"
                rx="3.5"
              />
            </g>
          ))}
        </g>

        <g data-p="face" transform={p.face}>
          <path d={MASK} fill={u('mask')} {...edge} strokeOpacity=".55" />
          <g data-p="blush" opacity={p.blush} fill="#ff8fb0">
            <ellipse cx="-76" cy="33" rx="13" ry="7" opacity=".75" />
            <ellipse cx="76" cy="33" rx="13" ry="7" opacity=".75" />
          </g>
          {p.eyes.map((e, i) => (
            <g key={i ? 'right' : 'left'} transform={e.eye}>
              <g data-p={`white-${i}`} opacity={e.white}>
                <ellipse rx="37" ry="40" fill="#fff" />
                <g clipPath={u('eye')}>
                  <g data-p={`pupil-${i}`} transform={e.pupil}>
                    <ellipse rx="25" ry="27.500" fill={u('iris')} />
                    <path
                      d="M-15 -12Q-12 -21 -3 -22"
                      fill="none"
                      stroke="#fff"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <circle cx="9" cy="11" r="4.6" fill="#fff" />
                    <circle cx="13.500" cy="1.500" r="2.300" fill="#fff" />
                  </g>
                  <path
                    data-p={`under-${i}`}
                    transform={e.under}
                    d="M-44 -26Q0 -46 44 -26V30H-44Z"
                    fill="#c3d6ff"
                    {...edge}
                  />
                  <path
                    data-p={`lid-${i}`}
                    transform={e.lid}
                    d="M-46 -40H46V44Q0 60 -46 44Z"
                    fill="#c3d6ff"
                    {...edge}
                  />
                </g>
                <ellipse rx="37" ry="40" fill="none" {...edge} />
              </g>
              <path
                data-p={`shut-${i}`}
                opacity={e.shut}
                d="M-22 6Q0 22 22 6"
                fill="none"
                stroke={INK}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                data-p={`arc-${i}`}
                opacity={e.arc}
                d="M-24 12Q0 -26 24 12"
                fill="none"
                stroke={INK}
                strokeWidth="7.500"
                strokeLinecap="round"
              />
            </g>
          ))}
          {p.eyes.map((e, i) => (
            <path
              key={i ? 'right' : 'left'}
              data-p={`brow-${i}`}
              transform={e.brow}
              d="M-11 2Q0 -4 11 2"
              fill="none"
              stroke={LINE}
              strokeWidth="5.500"
              strokeLinecap="round"
            />
          ))}
          {glasses && (
            <g fill="none" stroke={INK} strokeWidth="6">
              <circle cx="-48" cy="-6" r="43" />
              <circle cx="48" cy="-6" r="43" />
              <path d="M-6 -11Q0 -17 6 -11" />
            </g>
          )}
          <path d="M-6.500 11Q0 7 6.500 11Q6 19 0 20Q-6 19 -6.500 11Z" fill={INK} />
          <g transform="translate(0 28)">
            <path data-p="mouth" d={p.mouthOpen} fill="#1a2670" {...edge} />
            <g clipPath={u('lips')}>
              <g data-p="tongue" transform={p.tongue}>
                <ellipse rx="11" ry="10" fill="#7db0ff" />
              </g>
            </g>
            <path
              data-p="lip"
              d={p.mouthTop}
              fill="none"
              stroke={INK}
              strokeWidth="3.400"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
        {arm(0)}
        {arm(1)}
      </g>
    </svg>
  );
}
