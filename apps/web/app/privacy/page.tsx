import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What Outloud keeps about you, and how to take it back.',
};

const PARTS: [heading: string, points: string[]][] = [
  [
    'What we keep',
    [
      'As a guest: a random number in a cookie, so your streak finds you again. We don’t know who you are.',
      'If you sign in with Google: your name, email address and picture. We never see your password and can’t open anything else in your Google account.',
      'For each sign-in: the time, your IP address and which browser it was, to keep the account safe.',
      'What you do here: games, duels, code you run, and what you say to Pip in writing.',
    ],
  ],
  [
    'Your voice',
    [
      'Speech is turned into words inside your own browser. The recording never leaves your device.',
      'The words are then sent like a typed message.',
    ],
  ],
  [
    'Who else handles it',
    [
      'Vercel runs the site and Neon holds the database, in Singapore.',
      'Your code runs on a new machine with no internet, which is deleted right after.',
      'When Pip answers, your message and code go to an AI company to write the reply.',
      'There are no ads and no trackers, and we don’t sell anything.',
    ],
  ],
  [
    'Other people',
    [
      'Leaderboards and duels show your first name and last initial, with your picture. You can pick a nickname on your page.',
    ],
  ],
];

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="text-[clamp(2.8rem,8vw,4.5rem)] leading-[0.9] font-extrabold tracking-[-0.035em]">
        Privacy
      </h1>
      {PARTS.map(([heading, points]) => (
        <section key={heading} className="mt-10">
          <h2 className="text-2xl">{heading}</h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-soft">
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-2xl">Take it back</h2>
        <p className="mt-3 text-soft">
          Download or delete everything on{' '}
          <Link href="/you" className="link underline">
            your page
          </Link>
          . Deleting is immediate, and the last backup is gone within a day. For anything else, ask
          on{' '}
          <a
            href="https://github.com/ishyverma/outloud/issues"
            className="link underline"
            rel="noreferrer"
          >
            GitHub
          </a>
          .
        </p>
      </section>
    </main>
  );
}
