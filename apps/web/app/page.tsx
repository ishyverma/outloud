import { COMPANY_NAMES, PROBLEMS } from '@outloud/problems';
import Link from 'next/link';
import { GameCards } from '@/components/arcade/cards';
import { HeroDuel } from '@/components/demos/hero-duel';
import { Film } from '@/components/film';
import { Hub } from '@/components/hub';
import { Arrow } from '@/components/icons';
import { LeagueBadge } from '@/components/league';
import { Loud } from '@/components/loud';
import { type Landing, Piece, type PieceName } from '@/components/pieces';
import { Pip } from '@/components/pip';
import { Avatar } from '@/components/player';
import { Seen } from '@/components/seen';
import { SignIn } from '@/components/sign-in';
import { ToyPit } from '@/components/toy-pit';
import { TryOne } from '@/components/try-one';
import { LEAGUES, utcDay } from '@/lib/game';
import { googleReady } from '@/lib/server/auth';
import { board, today } from '@/lib/server/boards';
import { currentLearner, whoIs } from '@/lib/server/learner';
import { learningState } from '@/lib/server/learning';
import { dailyProblem } from '@/lib/server/picks';
import { newRounds } from '@/lib/server/rounds';

export const dynamic = 'force-dynamic';

const HERO: Landing[] = [
  ['coin', 40, 8, 3.6, -12],
  ['tree', 90, 5, 4, 14],
  ['hash', 28, 17, 3.2, 12],
  ['star', 85, 22, 2.4, -8],
  ['stack', 91, 29, 3.8, -8],
  ['bolt', 38, 29, 2.6, 10],
  ['bubble', 12, 6, 3.4, -10],
  ['flame', 78, 3, 3, 8],
  ['mic', 20, 26, 3.2, 18],
  ['bug', 60, 4, 3.2, -14],
  ['window', 32, 4, 3.8, 6],
];
const LAST: Landing[] = [
  ['stack', 57, 12, 4.4, -10],
  ['coin', 91, 10, 3.4, 12],
  ['bubble', 50, 58, 3.8, -8],
  ['star', 70, 7, 2.6, 8],
  ['window', 90, 48, 4, 14],
];
const FAIR: [PieceName, string, string][] = [
  ['coin', 'Free', 'Every problem, duel and answer. There is no paid plan to run into.'],
  ['hash', 'Honest opponents', 'If nobody is around you play a computer, and it always says so.'],
  [
    'bubble',
    'You see why',
    'After a game, every question comes with its answer and what gives it away.',
  ],
  ['shield', 'Kind streaks', 'Miss a day and a shield covers it. You earn more by practising.'],
];

/** For someone whose streak ended while they were away. */
function MissedYou({ name }: { name?: string }) {
  return (
    <section className="poster relative mb-5 overflow-hidden rounded-[2.25rem] px-7 py-10 text-white sm:px-11 sm:py-12">
      <ToyPit pieces={LAST} className="max-md:hidden" />
      <h1 className="relative z-10 max-w-[11ch] text-[clamp(2.6rem,6vw,4.4rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
        Good to see you, {name}.
      </h1>
      <p className="relative z-10 mt-4 max-w-[34ch] text-lg text-white/90">
        Your rating and solved problems are right where you left them. One minute starts a new
        streak.
      </p>
      <Link href="/sprint" className="btn btn-white relative z-10 mt-7 h-12 px-7 text-base">
        Play one minute
      </Link>
      <Pip mood="wave" className="absolute! right-[12%] -bottom-12 size-80 max-md:hidden" />
    </section>
  );
}

export default async function Home() {
  const me = await currentLearner();
  const state = await learningState();
  const started = state.wins.week.some((d) => d.active) || state.solved.size > 0;
  if (started && me) {
    const who = await whoIs(me);
    // Guests have a made-up name, such as Quiet Lynx, that only works whole.
    const name = who?.signedIn ? who.name.split(' ')[0] : who?.name;
    return (
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6">
        {state.wins.streak ? (
          <h1 className="mb-5 text-[clamp(2.2rem,5vw,3.2rem)] leading-[0.95] font-extrabold tracking-[-0.035em]">
            Welcome back, {name}.
          </h1>
        ) : (
          <MissedYou name={name} />
        )}
        <Hub me={me} wins={state.wins} />
      </main>
    );
  }
  const [stats, top] = await Promise.all([today(), board('pattern', me, 5)]);
  const daily = dailyProblem(utcDay());
  const blind = PROBLEMS.filter((p) => p.sheets.includes('blind75')).length;
  const neet = PROBLEMS.filter((p) => p.sheets.includes('neetcode150')).length;
  return (
    <main className="pb-24">
      <section className="poster relative mx-3 overflow-hidden rounded-[2.25rem] text-white sm:mx-5">
        <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="relative z-10 px-6 pt-10 pb-6 sm:px-11 sm:pt-14 lg:pb-16">
            <p className="rise text-lg font-medium text-white/85">
              Data structures and algorithms, as a game
            </p>
            <h1 className="rise mt-4 text-[clamp(3.6rem,8.4vw,7.6rem)] leading-[0.82] font-extrabold tracking-[-0.045em] [--i:1]">
              Learn it.
              <br />
              Duel it.
              <br />
              Climb.
            </h1>
            <p className="rise mt-6 max-w-[40ch] text-lg leading-snug text-white/90 [--i:2]">
              Live one-on-one duels, a daily problem and a ranked ladder, with Pip, a tutor who
              listens while you think out loud.
            </p>
            <div className="rise mt-8 flex flex-wrap items-center gap-3 [--i:3]">
              <Link href="/start" className="btn btn-white h-12 px-7 text-base">
                Get started <Arrow className="size-5" />
              </Link>
              <SignIn ready={googleReady()} to="/play" />
            </div>
            <p className="rise mt-5 text-[14px] text-white/75 [--i:4]">
              Free. No account needed to start.{' '}
              {stats.duels > 0 && `${stats.duels} duels played today.`}
            </p>
          </div>
          {/* The demo sits on the poster's bottom right corner, so the window runs off both edges. */}
          <div className="relative flex flex-col justify-end max-lg:-mr-px lg:min-h-[38rem]">
            <Pip
              mood="cheer"
              mic
              className="absolute! top-0 right-[14%] size-[21rem] max-lg:hidden"
              solid
            />
            <ToyPit pieces={HERO} pile className="max-lg:hidden" />
            <div
              data-floor
              className="relative ml-auto w-full max-w-[47rem] lg:w-[110%] lg:max-w-none"
            >
              <HeroDuel />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <TryOne
          rounds={newRounds(3, Math.floor(Date.now() / 86_400_000)).map((r) => ({
            statement: r.statement,
            options: r.options,
            answer: r.answer,
            why: r.why,
          }))}
        />
        <Loud />
        <section className="mt-24">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 className="max-w-[15ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
              Little games for the hard ideas
            </h2>
            <Link href="/games" className="btn btn-pip h-12 rounded-full px-7 text-base">
              Today's mix <Arrow className="size-5" />
            </Link>
          </div>
          <div className="mt-8">
            <GameCards kinds={['find', 'bug', 'stack', 'walk']} />
          </div>
        </section>
        <section className="mt-24">
          <h2 className="max-w-[18ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
            Four ways to play, every day
          </h2>
          <div className="mt-8 grid gap-3 sm:gap-5 md:grid-cols-6">
            <Link
              href="/play/pattern"
              className="tile poster relative flex min-h-72 flex-col p-7 text-white md:col-span-3"
            >
              <span className="text-white/80">Ranked · 60 seconds</span>
              <span className="mt-2 text-[2.4rem] leading-[0.92] font-extrabold tracking-[-0.035em] font-display">
                Pattern duel
              </span>
              <span className="mt-2 max-w-[26ch] text-white/85">
                See a problem, name the pattern. Faster than your opponent.
              </span>
              <span className="mt-auto flex gap-2 pt-6">
                {['Sliding window', 'Graphs'].map((o, i) => (
                  <span
                    key={o}
                    className={`rounded-xl px-3.5 py-2 text-[14px] font-medium ${i === 0 ? 'bg-white text-ink' : 'border border-white/35'}`}
                  >
                    {o}
                  </span>
                ))}
              </span>
              <Pip
                still
                mood="curious"
                className="peek absolute! -right-6 -bottom-12 size-52 max-sm:hidden"
              />
            </Link>
            <Link
              href="/play/code"
              className="tile relative flex min-h-72 flex-col bg-ink p-7 text-white md:col-span-3"
            >
              <span className="text-white/70">Ranked · one problem</span>
              <span className="mt-2 text-[2.4rem] leading-[0.92] font-extrabold tracking-[-0.035em] font-display">
                Code duel
              </span>
              <span className="mt-2 max-w-[28ch] text-white/80">
                Same problem, real judge, four languages. First accepted wins.
              </span>
              <span className="mt-auto grid gap-2 pt-6 font-mono text-[13px]">
                <span className="flex items-center justify-between rounded-xl bg-white/8 px-3.5 py-2.5">
                  <span>You</span>
                  <span className="font-sans font-semibold text-[#7fd6a4]">Accepted</span>
                </span>
                <span className="flex items-center justify-between rounded-xl bg-white/5 px-3.5 py-2.5 text-white/70">
                  <span>Rohan</span>
                  <span className="font-sans">9 of 12 tests</span>
                </span>
              </span>
            </Link>
            <Link href="/daily" className="tile paper flex min-h-64 flex-col p-7 md:col-span-2">
              <span className="text-soft">Everyone, one problem</span>
              <span className="mt-2 text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em] font-display">
                Daily problem
              </span>
              <span className="mt-auto pt-6">
                <span className="block text-soft">Today</span>
                <span className="mt-0.5 block font-display text-2xl font-bold tracking-[-0.02em]">
                  {daily.title}
                </span>
                <span className="mt-1 block text-[14px] text-soft">
                  {stats.dailySolved} solved so far. Fastest time wins.
                </span>
              </span>
            </Link>
            <Link
              href="/sprint"
              className="tile relative flex min-h-64 flex-col bg-sky p-7 text-ink md:col-span-2"
            >
              <span className="opacity-75">Solo · 60 seconds</span>
              <span className="mt-2 text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em] font-display">
                Pattern sprint
              </span>
              <span className="mt-auto flex items-end justify-between pt-6">
                <span className="max-w-[16ch]">Three misses and you're out.</span>
                <span className="font-display text-[5.5rem] leading-[0.75] font-extrabold tracking-[-0.05em] tabular-nums">
                  60
                </span>
              </span>
            </Link>
            <Link
              href="/learn"
              className="tile relative flex min-h-64 flex-col border border-line p-7 md:col-span-2"
            >
              <span className="text-soft">At your own pace</span>
              <span className="mt-2 text-[2rem] leading-[0.95] font-extrabold tracking-[-0.025em] font-display">
                Learn with Pip
              </span>
              <span className="mt-2 max-w-[24ch] text-soft">
                Talk it through out loud. Pip hears you, sees your code and draws.
              </span>
              <Pip still mood="happy" className="peek absolute! right-2 -bottom-14 size-44" />
            </Link>
          </div>
        </section>

        <Film />

        <section className="mt-24 grid items-start gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="max-w-[14ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
              Climb from Bronze to Master
            </h2>
            <p className="mt-4 max-w-[46ch] text-lg text-soft">
              Every duel moves your rating. Win against stronger players and it moves more. Each
              kind of duel has its own ladder.
            </p>
            <ol className="mt-8 grid grid-cols-3 gap-x-5 gap-y-4 sm:flex">
              {LEAGUES.map((l) => (
                <li key={l.name} className="grid justify-items-center gap-1.5">
                  <LeagueBadge name={l.name} className="size-12" />
                  <span className="text-[13px] font-semibold">{l.name}</span>
                  <span className="-mt-1 text-[12px] text-soft tabular-nums">
                    {l.from || 'Start'}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="tile border border-line p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-2xl">Top pattern duelists</h3>
              <Link href="/leaderboard" className="link">
                Leaderboard
              </Link>
            </div>
            <ol className="mt-4 grid gap-1">
              {top.list.length ? (
                top.list.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-1 py-2">
                    <span className="w-5 text-soft tabular-nums">{p.rank}</span>
                    <Avatar name={p.name} image={p.image} className="size-8 text-[12px]" />
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="font-semibold tabular-nums">{p.value}</span>
                  </li>
                ))
              ) : (
                <li className="py-8 text-soft">
                  The board is empty. One win puts you on top of it.
                </li>
              )}
            </ol>
          </div>
        </section>

        <section className="mt-24">
          <h2 className="max-w-[16ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.92] font-extrabold tracking-[-0.035em]">
            A fair game, all the way through
          </h2>
          <ul className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {FAIR.map(([piece, name, about]) => (
              <li key={name}>
                <Piece name={piece} className="size-14" />
                <h3 className="mt-3 text-xl">{name}</h3>
                <p className="mt-1 max-w-[32ch] text-soft">{about}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-24 grid gap-3 sm:gap-5 md:grid-cols-3">
          {[
            [
              String(PROBLEMS.length),
              'original problems in 17 patterns, in Python, JavaScript, C++ and Java',
            ],
            [
              `${blind} + ${neet}`,
              'of the Blind 75 and NeetCode 150 lists, each matched to its classic',
            ],
            [
              String(Object.keys(COMPANY_NAMES).length),
              'companies tagged, so you can practise for the one you want',
            ],
          ].map(([n, t]) => (
            <div key={t} className="tile paper p-7">
              <p className="font-display text-5xl font-extrabold tracking-[-0.03em]">{n}</p>
              <p className="mt-2 max-w-[30ch] text-soft">{t}</p>
            </div>
          ))}
        </section>

        <Seen className="poster relative mt-24 overflow-hidden rounded-[2.25rem] px-7 py-12 text-white sm:px-12">
          <ToyPit pieces={LAST} className="max-md:hidden" />
          <h2 className="relative z-10 max-w-[13ch] text-[clamp(2.6rem,6vw,4.4rem)] leading-[0.88] font-extrabold tracking-[-0.04em]">
            Your first duel takes a minute
          </h2>
          <div className="relative z-10 mt-8 flex flex-wrap gap-3">
            <Link href="/play/pattern" className="btn btn-white h-12 px-7 text-base">
              Play now
            </Link>
            <SignIn ready={googleReady()} to="/play" />
          </div>
          <Pip mood="proud" className="absolute! right-[6%] -bottom-24 size-96 max-md:hidden" />
        </Seen>
        <p className="mt-8 flex gap-5 text-[14px] text-soft">
          <Link href="/privacy" className="link">
            Privacy
          </Link>
          <a href="https://github.com/ishyverma/outloud" className="link" rel="noreferrer">
            Source code
          </a>
        </p>
      </div>
    </main>
  );
}
