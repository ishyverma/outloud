import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Geist, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { Clicks } from '@/components/clicks';
import { Header } from '@/components/header';
import { TabBar } from '@/components/tab-bar';
import { currentLearner, whoIs } from '@/lib/server/learner';
import { streakOf } from '@/lib/server/learning';
import './globals.css';
import './arcade.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist' });
const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  axes: ['opsz'],
});
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-code' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL ?? 'http://127.0.0.1:3100'),
  title: { default: 'Outloud', template: '%s | Outloud' },
  description:
    'Data structures and algorithms, as a game. One-minute duels, a daily problem and a tutor who listens while you think out loud. Free.',
};
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#08090a' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

// Runs before the first paint, so the page never flashes the wrong theme.
// It also says whether solid 3D is worth trying here.
// The time zone lets the server know when a learner's day starts.
const THEME = `document.documentElement.dataset.theme=localStorage.getItem('outloud:theme')??(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.cookie='tz='+Intl.DateTimeFormat().resolvedOptions().timeZone+';path=/;max-age=31536000;samesite=lax';window.WebGL2RenderingContext&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!(navigator.connection&&navigator.connection.saveData)&&!(navigator.deviceMemory<3)&&(document.documentElement.dataset.gl='')`;

export default async function Layout({ children }: { children: ReactNode }) {
  const id = await currentLearner().catch(() => undefined);
  const me = id ? await whoIs(id).catch(() => undefined) : undefined;
  const streak = id ? await streakOf(id).catch(() => undefined) : undefined;
  return (
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>
        <Header
          me={me}
          streak={
            streak && {
              days: streak.streak,
              today: Boolean(streak.week.at(-1)?.active),
            }
          }
        />
        {children}
        <TabBar me={me} />
        <Clicks />
      </body>
    </html>
  );
}
