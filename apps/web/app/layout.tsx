import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Public_Sans } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

const sans = Public_Sans({ subsets: ['latin'], variable: '--font-public' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-code' });

export const metadata: Metadata = {
  title: { default: 'Outloud', template: '%s | Outloud' },
  description:
    'Practise data structures and algorithms by talking them through with an AI tutor. Free, with a real judge and mock interviews.',
};
export const viewport: Viewport = { themeColor: '#e9eeeb' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <header className="flex h-14 items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="text-lg font-bold">
            Outloud
          </Link>
          <nav className="flex gap-1 text-[15px]">
            {[
              ['/', 'Problems'],
              ['/interview', 'Interviews'],
              ['/progress', 'Progress'],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href as string}
                className="rounded-md px-2 py-2 hover:bg-paper sm:px-2.5"
              >
                {label}
              </Link>
            ))}
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
