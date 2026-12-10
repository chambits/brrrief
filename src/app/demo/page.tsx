import type { Metadata } from 'next';
import { RecapPage } from '@/components/RecapPage';
import { loadDemo } from '@/recap/load';

export const metadata: Metadata = { title: 'Demo brief' };

// The newest invented day, for showing Brrrief to people outside the team.
export default function DemoPage() {
  const library = loadDemo();
  const latest = library.days.at(-1);
  if (!latest) throw new Error('No sample days found in the fixtures folder');
  return <RecapPage library={library} date={latest.date} eyebrow="Demo brief" homeHref="/" />;
}
