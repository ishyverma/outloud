import { z } from 'zod';
import { CARD, card } from '@/lib/server/card';
import { sprintToBeat } from '@/lib/server/games';

export const alt = 'A pattern sprint score to beat on Outloud.';
export const size = CARD;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const s = id.success ? await sprintToBeat(id.data) : undefined;
  if (!s) return card(['60 seconds.', 'Go.'], 'Name the pattern behind each problem');
  const first = s.name.length <= 12 ? s.name : (s.name.split(' ')[0] ?? s.name);
  return card(
    [first.length > 11 ? `${first.slice(0, 10)}.` : first, `got ${s.score}.`, 'Beat it?'],
    'Same questions. 60 seconds.',
    'curious',
  );
}
