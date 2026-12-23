import type { Metadata } from 'next';
import { Welcome } from '@/components/welcome';

export const metadata: Metadata = { title: 'Get started' };

/** The first screens for someone who arrives from a video, a friend or the front page. */
export default function Start() {
  return <Welcome />;
}
