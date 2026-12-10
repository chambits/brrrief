import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import { recapSchema, type Recap } from './schema';

// Daily files written by the routine live in data/. Until the first one exists, the invented
// sample days in fixtures/ are shown so the page can be built and looked at.
const DATA_DIR = path.join(process.cwd(), 'data');
const FIXTURE_DIR = path.join(process.cwd(), 'src', 'recap', 'fixtures');
const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.json$/;

function readDays(dir: string): Recap[] {
  const days: Recap[] = [];
  // A fresh clone has no data/ yet.
  if (!existsSync(dir)) return days;
  for (const file of readdirSync(dir).toSorted()) {
    const match = DAY_FILE.exec(file);
    if (!match) continue;
    const parsed = recapSchema.safeParse(JSON.parse(readFileSync(path.join(dir, file), 'utf8')));
    // A bad file fails the build, so the last good deployment stays live.
    if (!parsed.success) throw new Error(`${path.relative(process.cwd(), path.join(dir, file))} is not a valid recap:\n${parsed.error.message}`);
    if (parsed.data.date !== match[1]) throw new Error(`${file} says its date is ${parsed.data.date}`);
    days.push(parsed.data);
  }
  return days;
}

// `sample` is true when the days are the invented ones.
export type Library = { days: Recap[]; sample: boolean };

// The invented team, always available at /demo.
export const loadDemo = cache((): Library => ({ days: readDays(FIXTURE_DIR), sample: true }));

// Oldest first. React's cache() lasts one render, so a page that asks more than once reads the
// files once; each page and the avatar route still read them for themselves.
export const loadLibrary = cache((): Library => {
  const real = readDays(DATA_DIR);
  return real.length > 0 ? { days: real, sample: false } : loadDemo();
});
