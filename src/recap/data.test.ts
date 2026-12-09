import { describe, expect, it } from 'vitest';
import { loadLibrary } from './load';
import { buildView } from './view';

// The routine runs this after writing a daily file: every file in data/ must be a valid recap
// that the page can draw.
describe('daily files', () => {
  it('are all valid and drawable', () => {
    const { days } = loadLibrary();
    expect(days.length).toBeGreaterThan(0);
    for (const day of days) expect(() => buildView(day)).not.toThrow();
  });
});
