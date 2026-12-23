import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const CARD = { width: 1200, height: 630 };

/** The picture shown when someone shares a link. */
export async function card(lines: string[], small: string, mood: 'cheer' | 'curious' = 'cheer') {
  const [font, pip] = await Promise.all([
    readFile(path.join(process.cwd(), 'film/fonts/bricolage-800.ttf')),
    readFile(path.join(process.cwd(), `public/pip/${mood}.svg`), 'base64'),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        color: '#fff',
        background: 'linear-gradient(112deg, #1f45dd 8%, #3f70fb 48%, #86aaff 100%)',
        fontFamily: 'Bricolage',
        letterSpacing: '-0.04em',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 0 60px 72px',
          width: 760,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 124, lineHeight: 0.9 }}>
          {lines.map((l) => (
            <div key={l} style={{ display: 'flex' }}>
              {l}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 34, letterSpacing: '-0.02em', opacity: 0.9 }}>
            {small}
          </div>
          <div style={{ display: 'flex', marginTop: 10, fontSize: 44 }}>Outloud</div>
        </div>
      </div>
      <img
        alt=""
        src={`data:image/svg+xml;base64,${pip}`}
        width={620}
        height={620}
        style={{ position: 'absolute', right: -50, bottom: -70 }}
      />
    </div>,
    { ...CARD, fonts: [{ name: 'Bricolage', data: font, weight: 800 }] },
  );
}
