import { redirect } from 'next/navigation';

/** Progress moved to your profile. */
export default function Progress() {
  redirect('/you');
}
