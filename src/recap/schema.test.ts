import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { recapSchema } from './schema';

const fixture = () => JSON.parse(readFileSync(new URL('./fixtures/2026-10-15.json', import.meta.url), 'utf8'));
const messages = (input: unknown) => recapSchema.safeParse(input).error?.issues.map((i) => i.message) ?? [];

describe('recap schema', () => {
  it('accepts both sample days', () => {
    expect(messages(fixture())).toEqual([]);
    expect(messages(JSON.parse(readFileSync(new URL('./fixtures/2026-10-14.json', import.meta.url), 'utf8')))).toEqual([]);
  });

  it('rejects a new-ticket total the page cannot itemise', () => {
    const recap = fixture();
    recap.totals.ticketsCreated = 15;
    expect(messages(recap)).toContain('totals.ticketsCreated is 15 but newTickets lists 7');
  });

  it('rejects a ticket that is in the ice twice', () => {
    const recap = fixture();
    recap.frozenOverflow.push({ key: recap.frozen[0].key, url: recap.frozen[0].url });
    expect(messages(recap)).toContain('BIKE-341 is in the ice more than once');
  });

  it('rejects a boss count that does not match the ice', () => {
    const recap = fixture();
    recap.boss.healthNow = 8;
    expect(messages(recap)).toContain('boss.healthNow is 8 but 9 tickets are in the ice');
  });

  it('rejects a ticket that is both thawed and frozen', () => {
    const recap = fixture();
    recap.thawed.push({ key: 'BIKE-362', url: 'https://example.atlassian.net/browse/BIKE-362' });
    expect(messages(recap)).toContain('BIKE-362 is listed as both thawed and frozen');
  });

  it('rejects a ticket frozen for less than a week', () => {
    const recap = fixture();
    recap.frozen[0].daysStale = 3;
    expect(recapSchema.safeParse(recap).success).toBe(false);
  });

  it('accepts an exact window and rejects one that ends before it starts', () => {
    const recap = fixture();
    recap.period = { ...recap.period, since: '2026-11-26T07:30:00+01:00', until: '2026-11-27T07:30:00+01:00' };
    expect(recapSchema.safeParse(recap).success).toBe(true);
    recap.period.until = '2026-11-26T07:00:00+01:00';
    expect(recapSchema.safeParse(recap).success).toBe(false);
  });

  it('accepts a file written before reviews existed', () => {
    const older = fixture();
    delete older.reviews;
    expect(recapSchema.parse(older).reviews).toEqual([]);
  });

  it('rejects a review title too long to show without cutting it', () => {
    const recap = fixture();
    recap.people[0].toReview = [{ key: 'DEMO-1', title: 'A title that is plainly much too long for a card', author: 'Emeka', workingDays: 0 }];
    expect(recapSchema.safeParse(recap).success).toBe(false);
    recap.people[0].toReview = [{ key: 'DEMO-1', title: 'Fits alone, not with the name', author: 'Maximilian', workingDays: 0 }];
    expect(recapSchema.safeParse(recap).success).toBe(false);
  });

  it('rejects a review whose author is also its reviewer', () => {
    const recap = fixture();
    recap.reviews[0].reviewerId = recap.reviews[0].authorId;
    expect(recapSchema.safeParse(recap).success).toBe(false);
  });
});
