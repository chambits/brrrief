import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { recapSchema, type Recap } from './schema';
import { buildView, compactKeys, formatDate, iceNote, previousLabel, type IceGridCard } from './view';

const load = (date: string): Recap => recapSchema.parse(JSON.parse(readFileSync(new URL(`./fixtures/${date}.json`, import.meta.url), 'utf8')));
const day = () => load('2026-10-15');
// The same day with nothing waiting for review, for the rules that are about the rest of Today.
const noReviews = (): Recap => ({ ...day(), reviews: [] });

describe('today', () => {
  it('shows at most three blockers, without naming anyone, and one row for everything that came back', () => {
    const { blockers, back, ask } = buildView(noReviews()).today;
    expect(blockers.map((b) => b.key)).toEqual(['BIKE-204', 'BIKE-341', 'BIKE-318']);
    expect(blockers[0]).toMatchObject({ days: '71', tier: 'deep', blocks: 'Blocks BIKE-398, BIKE-399' });
    expect(blockers.map((b) => b.marker)).toEqual([undefined, 'Thicker today', 'New today']);
    expect(back?.tickets.map((t) => t.key)).toEqual(['BIKE-352', 'BIKE-301', 'BIKE-388']);
    expect(back?.text).toBe('came back since the last brief');
    expect(ask).toBe('3 blockers nobody is on yet. Who can pick one up today?');
    const names = day().people.map((p) => p.name);
    for (const name of names) expect(JSON.stringify(blockers)).not.toContain(name);
  });

  it('points to the ice step when there are more blockers than fit', () => {
    const recap = noReviews();
    recap.frozen.push({ key: 'DEMO-1', url: 'https://example.atlassian.net/browse/DEMO-1', kind: 'blocker', daysStale: 8 });
    recap.boss.healthNow += 1;
    const { blockers, hint } = buildView(recap).today;
    expect(blockers).toHaveLength(3);
    expect(hint).toBe('+ 1 more on The ice step.');
  });

  it('says what kind of ticket came back when there is only one kind', () => {
    const recap = day();
    recap.alerts = recap.alerts.filter((a) => a.kind === 'reopened');
    expect(buildView(recap, '2026-10-14').today.back).toMatchObject({ text: 'reopened since yesterday' });
  });

  it('says so when nothing needs attention', () => {
    const recap = noReviews();
    recap.frozen = recap.frozen.filter((t) => t.kind !== 'blocker');
    recap.alerts = [];
    expect(buildView(recap).today).toMatchObject({ blockers: [], ask: 'Nothing needs attention today.' });
    expect(buildView(recap).today.back).toBeUndefined();
  });

  it('puts reviews in the first column: longest wait first, never naming the reviewer', () => {
    const { review } = buildView(day()).today.forecast;
    expect(review.headline).toBe('8 waiting for review');
    expect(review.ask).toBe('3 need a reviewer. Who can take one?');
    expect(review.rows.map((r) => [r.key, r.waited, r.unit, r.note])).toEqual([
      ['BIKE-431', '4', 'working days', 'no reviewer'],
      ['BIKE-437', '3', 'working days', 'no reviewer'],
      ['BIKE-428', '2', 'working days', 'in review'],
    ]);
    for (const person of day().people) expect(JSON.stringify(review)).not.toContain(person.name);
  });

  it('keeps every row of a column, so the ones that do not fit can be opened', () => {
    const { review } = buildView(day()).today.forecast;
    expect(review.rows).toHaveLength(3);
    expect(review.all.map((r) => r.key)).toEqual(['BIKE-431', 'BIKE-437', 'BIKE-428', 'BIKE-446', 'BIKE-443', 'BIKE-447', 'BIKE-448', 'BIKE-451']);
    expect(review.footTickets?.map((t) => t.key)).toEqual(['BIKE-352', 'BIKE-301', 'BIKE-388']);
  });

  it('treats a review with changes requested as back with its author', () => {
    const { review } = buildView(day()).today.forecast;
    expect(review.rows.map((r) => r.key)).not.toContain('BIKE-388');
    expect(review.foot).toBe('Back with the author: BIKE-352, BIKE-301, BIKE-388');
  });

  it('warns about tickets that freeze within days, soonest first', () => {
    const { warning } = buildView(day()).today.forecast;
    expect(warning.headline).toBe('4 about to freeze');
    expect(warning.rows.map((r) => [r.key, r.when])).toEqual([['BIKE-409', 'tomorrow'], ['BIKE-415', 'Monday'], ['BIKE-423', 'Monday']]);
    expect(warning.foot).toBe('+ 1 more. Any move resets the clock.');
  });

  it('counts what the blockers hold up and who else in the ice has an owner', () => {
    const { blockers } = buildView(day()).today.forecast;
    expect(blockers.headline).toBe('3 nobody is on yet');
    expect(blockers.ask).toBe('These hold up 4 other tickets. Who can pick one up?');
    expect(blockers.rows.map((r) => [r.key, r.holds, r.days])).toEqual([['BIKE-204', 'blocks 2', '71'], ['BIKE-341', 'blocks 1', '30'], ['BIKE-318', 'blocks 1', '7']]);
  });

  it('has a calm line for each column on a quiet day', () => {
    const recap: Recap = { ...day(), reviews: [], freezingSoon: [], alerts: [], frozen: day().frozen.filter((t) => t.kind !== 'blocker') };
    const { review, warning, blockers } = buildView(recap).today.forecast;
    expect([review.headline, warning.headline, blockers.headline]).toEqual(['Nothing waiting for review', 'Nothing about to freeze', 'No blockers']);
    expect([review.rows, warning.rows, blockers.rows]).toEqual([[], [], []]);
  });

  it('names the previous brief’s day', () => {
    expect(previousLabel('2026-11-27', '2026-11-26')).toBe('yesterday');
    expect(previousLabel('2026-11-30', '2026-11-27')).toBe('Friday');
    expect(previousLabel('2026-11-27')).toBe('the last brief');
    expect(previousLabel('2026-11-27', '2026-11-10')).toBe('the last brief');
  });

  it('leaves GitHub numbers out, not at zero, when GitHub is not connected', () => {
    expect(buildView(day(), '2026-10-14').today.totals).toEqual({ lead: 'Since yesterday:', parts: ['9 PRs opened', '6 merged', '7 new tickets', '5 done'] });
    expect(buildView(load('2026-10-14')).today.totals).toEqual({ lead: 'Since the last brief:', parts: ['3 new tickets', '1 done'] });
  });

  it('draws one cube per ticket in the ice and one tile per cleared ticket, and names what changed', () => {
    const { cubes, tiles, headline, change, legend } = buildView(day(), '2026-10-14').today.boss;
    expect(cubes.map((c) => c.variant)).toEqual([...Array(3).fill('blocker'), ...Array(6).fill('stuck')]);
    expect(cubes.map((c) => c.frozeToday)).toEqual([true, ...Array(8).fill(false)]);
    expect(tiles.map((t) => t.fresh)).toEqual([true, ...Array(5).fill(false)]);
    expect([headline, change]).toEqual(['9 in the ice', 'Same as yesterday']);
    expect(legend.map((l) => [l.label, l.tickets])).toEqual([
      ['3 blockers', undefined],
      ['6 stuck', undefined],
      ['froze over today', 'BIKE-318'],
      ['thawed since yesterday', 'BIKE-359'],
      ['5 thawed earlier this week', undefined],
    ]);
  });

  it('sizes the winter’s cube by how much of the week’s starting ice is left', () => {
    const winter = (boss: Partial<{ healthStart: number; healthPrevious: number; healthNow: number }>) => {
      const recap = day();
      Object.assign(recap.boss, boss);
      return buildView(recap, '2026-10-14').today.boss.winter;
    };
    // The fixture: 14 at the start of the week, 9 now and yesterday, one ticket thawed.
    expect(winter({})).toEqual({ tier: 'frozen', was: 'frozen', change: 'same', thawed: true, line: '36% thawed this week' });
    expect(winter({ healthPrevious: 12 })).toMatchObject({ tier: 'frozen', was: 'solid', change: 'shrank' });
    expect(winter({ healthPrevious: 7 })?.change).toBe('grew');
    expect(winter({ healthStart: 6 })).toMatchObject({ tier: 'deep', line: '50% more ice than the week started with' });
    expect(winter({ healthStart: 40 })?.tier).toBe('frosted');
    expect(winter({ healthNow: 0 })).toMatchObject({ tier: 'free', line: 'All thawed this week. Winter is over.' });

    const recap = day();
    recap.boss.kind = 'milestone';
    expect(buildView(recap, '2026-10-14').today.boss.winter).toBeUndefined();
  });
});

describe('a teammate’s turn', () => {
  const people = () => buildView(day()).people;
  const url = (key: string) => `https://example.atlassian.net/browse/${key}`;
  const step = (name: string, recap = day()) => buildView(recap).people.find((p) => p.name === name)!;

  it('names a stuck ticket only on its owner’s step', () => {
    const { items, more } = step('Hana').hand;
    expect(items.map((t) => t.key)).toEqual(['BIKE-371', 'BIKE-384']);
    expect(items[0]).toMatchObject({ url: url('BIKE-371'), ask: 'Is anything in the way?' });
    expect(items[0].line).toMatch(/^has not moved for \d+ days\.$/);
    expect(more).toBe('');
    for (const other of people().filter((p) => p.name !== 'Hana')) expect(JSON.stringify(other.hand)).not.toContain('BIKE-371');
  });

  it('on a full step, points the stuck tickets at the ice instead of running off the screen', () => {
    const ingrid = step('Ingrid');
    expect(ingrid.rows).toHaveLength(5);
    expect(ingrid.hand).toEqual({ items: [], more: '1 stuck ticket of yours is on The ice step.' });
  });

  it('explains a ticket that waits on an unowned blocker', () => {
    expect(step('Paulo').hand.items[0]).toMatchObject({ line: 'is waiting on BIKE-341.', ask: 'Nobody is on that yet.' });
  });

  it('shows what waits on a person, with a short title and whose pull request it is', () => {
    expect(step('Nadia').reviews.toReview.items).toEqual([{ ticket: { key: 'BIKE-447', url: url('BIKE-447') }, who: "Emeka's PR", right: 'since this morning', line: 'Pass renewal reminders', unblocks: undefined }]);
    expect(step('Paulo').reviews.toReview.items[0]).toMatchObject({ right: '1 day' });
  });

  it('shows a person’s own pull requests that still wait, and whether anyone has them', () => {
    expect(step('Nadia').reviews.waiting.items).toEqual([{ ticket: { key: 'BIKE-431', url: url('BIKE-431') }, tag: 'No reviewer yet', right: '4 days', line: 'Battery level on the bike card' }]);
    expect(step('Emeka').reviews.waiting.items[0]).toMatchObject({ who: 'with Nadia', right: 'today' });
  });

  it('shows yesterday’s reviews in both directions as facts, with what happened after', () => {
    const { unblocked } = step('Nadia').reviews;
    expect(unblocked.all).toEqual([
      { phrase: 'You reviewed for', name: 'Ingrid', ticket: { key: 'BIKE-420', url: url('BIKE-420') }, note: 'merged after your review', withinADay: true, unblocks: 0 },
      { phrase: 'Reviewed by', name: 'Paulo', ticket: { key: 'BIKE-412', url: url('BIKE-412') }, note: 'merged after the review', withinADay: false, unblocks: 0 },
    ]);
    expect(unblocked.warm).toBe(true);
  });

  it('puts reviews picked up within a day first, and names a review that asked for changes', () => {
    expect(step('Ingrid').reviews.unblocked.all[0]).toMatchObject({ ticket: { key: 'BIKE-434' }, withinADay: true });
    const recap = day();
    recap.people.find((p) => p.name === 'Paulo')!.reviewedFor = [{ name: 'Nadia', key: 'DEMO-1', verdict: 'changes-requested' }];
    expect(step('Paulo', recap).reviews.unblocked.items[0].note).toBe('you asked for changes');
  });

  it('marks a review whose ticket other work waits on', () => {
    expect(step('Ingrid').reviews.toReview.all[0]).toMatchObject({ ticket: { key: 'BIKE-428' }, unblocks: 2 });
    expect(step('Ingrid').reviews.unblocked.all.find((item) => item.ticket.key === 'BIKE-434')).toMatchObject({ unblocks: 1, withinADay: true });
    expect(step('Nadia').reviews.unblocked.all.every((item) => item.unblocks === 0)).toBe(true);
  });

  it('marks a moved row whose ticket left the ice since the last brief', () => {
    const yuki = step('Yuki');
    expect(yuki.rows.find((row) => row.tickets[0].key === 'BIKE-359')?.thawed).toBe(true);
    expect(yuki.rows.filter((row) => row.thawed)).toHaveLength(1);
  });

  it('never says anyone thanked anyone', () => {
    for (const person of people()) expect(JSON.stringify(person.reviews).toLowerCase()).not.toContain('thank');
  });

  it('keeps all three boxes on a quiet day, each with one calm line', () => {
    const { toReview, waiting, unblocked } = step('Hana').reviews;
    expect([toReview.items, waiting.items, unblocked.items]).toEqual([[], [], []]);
    expect([toReview.empty, waiting.empty, unblocked.empty]).toEqual(['Nothing to review today.', 'Nothing waiting.', 'No reviews either way yesterday.']);
    expect(unblocked.warm).toBe(false);
    expect([toReview.yours, step('Nadia').reviews.toReview.yours]).toEqual([false, true]);
  });

  it('shows the oldest reviews in a box and keeps the rest to open', () => {
    const { toReview } = step('Ingrid').reviews;
    expect(toReview.all.map((item) => item.ticket.key)).toEqual(['BIKE-428', 'BIKE-448', 'BIKE-451']);
    expect(toReview.items.length).toBeLessThanOrEqual(2);
    expect(toReview.items[0].ticket.key).toBe('BIKE-428');
  });

  it('never counts or ranks reviews', () => {
    for (const person of people()) expect(JSON.stringify(person.reviews)).not.toMatch(/\b\d+ (reviews?|PRs)\b/);
  });

  it('reads a person’s reviews off the day’s queue in files written before they had their own lists', () => {
    const recap = day();
    for (const person of recap.people) Object.assign(person, { toReview: undefined, waiting: undefined, reviewedFor: undefined, reviewedBy: undefined });
    const nadia = step('Nadia', recap).reviews;
    expect(nadia.toReview.items[0]).toMatchObject({ ticket: { key: 'BIKE-447' }, who: "Emeka's PR", line: 'pass renewal reminders' });
    expect(nadia.waiting.items[0]).toMatchObject({ ticket: { key: 'BIKE-431' }, tag: 'No reviewer yet', right: '4 days' });
  });

  it('gives a person with no moves an empty list, not a label', () => {
    expect(step('Hana').rows).toEqual([]);
  });

  it('tells what moved with finished work first, one line each once there are more than four rows', () => {
    const emeka = step('Emeka');
    expect(emeka.rows.map((row) => row.status)).toEqual(['Done', 'Done', 'Merged', 'Merged', 'Opened', 'Reopened']);
    expect(emeka.compact).toBe(true);
  });

  it('keeps every ticket of a row, so the ones not shown can be opened', () => {
    const recap = day();
    const nadia = recap.people.find((p) => p.name === 'Nadia')!;
    nadia.items[0].tickets = [1, 2, 3, 4, 5].map((n) => ({ key: `DEMO-${n}`, url: url(`DEMO-${n}`) }));
    expect(step('Nadia', recap).rows.find((r) => r.tickets.length === 5)).toBeDefined();
  });

  it('says what each ticket of a row did, from its own line or from the parts of the row’s line', () => {
    const recap = day();
    const nadia = recap.people.find((p) => p.name === 'Nadia')!;
    nadia.items[0] = { ...nadia.items[0], tickets: [{ key: 'DEMO-1', url: url('DEMO-1') }, { key: 'DEMO-2', url: url('DEMO-2'), summary: 'its own line' }], summary: 'first part; second part' };
    const row = step('Nadia', recap).rows.find((r) => r.tickets.length === 2)!;
    expect(row.tickets.map((t) => t.note)).toEqual(['first part', 'its own line']);
  });

  it('shows the team’s own status name when there is one', () => {
    expect(step('Yuki').rows[1]).toMatchObject({ status: 'On staging', tone: 'review' });
  });
});

describe('the ice', () => {
  const url = (key: string) => `https://example.atlassian.net/browse/${key}`;
  const label = (card: IceGridCard) => (card.kind === 'single' ? card.ticket.key : card.kind === 'chain' ? `${card.blocker.key}>${card.blocked.key}` : card.tickets.map((t) => t.key).join('+'));
  // A plain stuck ticket for the cases the fixture does not cover.
  const stuck = (key: string, daysStale: number, extra: Partial<Recap['frozen'][number]> = {}): Recap['frozen'][number] => ({ key, url: url(key), kind: 'stuck', daysStale, assigneeId: 'p-yuki', pr: null, ...extra });

  it('puts chains and blockers first, then everything else, oldest first, and keeps the last cell for the question', () => {
    const { cards, count, rest, question } = buildView(day()).ice;
    expect(cards.map(label)).toEqual(['BIKE-204', 'BIKE-341>BIKE-342', 'BIKE-318', 'BIKE-371', 'BIKE-362', 'BIKE-384+BIKE-391+BIKE-393']);
    expect(count).toBe(9);
    expect(rest).toEqual([]);
    expect(question).toEqual({ hint: 'Thawing BIKE-341 also frees BIKE-342.' });
  });

  it('chains a blocker to the ticket it holds up only when that ticket is in the ice too', () => {
    const { cards } = buildView(day()).ice;
    const chain = cards.find((c) => c.kind === 'chain');
    expect(chain).toMatchObject({ blocker: { key: 'BIKE-341', blocker: true }, blocked: { key: 'BIKE-342', blocker: false, note: 'Waits on BIKE-341.' } });
    // BIKE-318 blocks BIKE-402, which is not in the ice: a card of its own.
    expect(cards.find((c) => c.kind === 'single' && c.ticket.key === 'BIKE-318')).toBeDefined();

    const recap = day();
    recap.frozen = recap.frozen.filter((t) => t.key !== 'BIKE-342');
    const { cards: without, question } = buildView(recap).ice;
    expect(without.some((c) => c.kind === 'chain')).toBe(false);
    expect(question?.hint).toBe('The oldest is BIKE-204 at 71 days.');
  });

  it('groups three or more tickets that froze on the same day, but not two', () => {
    const recap = day();
    const group = buildView(recap).ice.cards.find((c) => c.kind === 'group');
    expect(group).toMatchObject({ days: '9', tier: 'frosted', note: 'All 3 froze on 6 Oct. Same cause?' });

    recap.frozen = recap.frozen.filter((t) => t.key !== 'BIKE-391');
    expect(buildView(recap).ice.cards.some((c) => c.kind === 'group')).toBe(false);

    // Without a recorded date, the same age means the same day.
    const old = day();
    old.frozen = [stuck('A-1', 15), stuck('A-2', 15), stuck('A-3', 15), stuck('A-4', 9), stuck('A-5', 9)];
    expect(buildView(old).ice.cards.map(label)).toEqual(['A-1+A-2+A-3', 'A-4', 'A-5']);
  });

  it('writes the note from the first rule that applies, and never a name', () => {
    expect(iceNote(stuck('A-1', 8, { assigneeId: undefined, pr: null }))).toBe('No PR yet. Nobody is on it.');
    expect(iceNote(stuck('A-1', 8, { pr: { number: 171, state: 'waiting-review' } }))).toBe('PR 171 waiting for review.');
    expect(iceNote(stuck('A-1', 8, { pr: { number: 182, state: 'open-comments', openComments: 2 } }))).toBe('PR 182 has 2 open comments.');
    expect(iceNote(stuck('A-1', 8, { pr: { number: 9, state: 'open-comments', openComments: 1 } }))).toBe('PR 9 has 1 open comment.');
    expect(iceNote(stuck('A-1', 8, { pr: null }))).toBe('No PR yet.');
    expect(iceNote(stuck('A-1', 8, { pr: { number: 176, state: 'none' } }))).toBe('');
    // Written before PRs were recorded: only say when nobody is on it.
    expect(iceNote(stuck('A-1', 8, { pr: undefined }))).toBe('');
    expect(iceNote(stuck('A-1', 8, { pr: undefined, assigneeId: undefined }))).toBe('Nobody is on it.');

    const view = JSON.stringify(buildView(day()).ice);
    expect(view).not.toContain('Has an owner');
    for (const name of day().people.map((p) => p.name)) expect(view).not.toContain(name);
  });

  it('marks blockers and tickets that froze today, and nothing else', () => {
    const singles = buildView(day()).ice.cards.flatMap((c) => (c.kind === 'single' ? [c.ticket] : []));
    const flags = Object.fromEntries(singles.map((t) => [t.key, [t.blocker, t.newToday]]));
    expect(flags).toEqual({ 'BIKE-204': [true, false], 'BIKE-318': [true, true], 'BIKE-371': [false, false], 'BIKE-362': [false, false] });
  });

  it('sends the tickets that do not fit nine cells to the footer, in order', () => {
    const recap = day();
    recap.frozen = Array.from({ length: 11 }, (_, k) => stuck(`A-${k + 1}`, 30 - k));
    recap.frozenOverflow = [{ key: 'B-1', url: url('B-1') }];
    const { cards, rest, count } = buildView(recap).ice;
    expect(cards.map(label)).toEqual(['A-1', 'A-2', 'A-3', 'A-4', 'A-5', 'A-6', 'A-7', 'A-8']);
    expect(rest.map((t) => t.key)).toEqual(['A-9', 'A-10', 'A-11', 'B-1']);
    expect(count).toBe(12);

    // A wide card that does not fit before the question moves to the footer with everything after it.
    const wide = day();
    wide.frozen = [...Array.from({ length: 7 }, (_, k) => stuck(`A-${k + 1}`, 40 - k)), stuck('G-1', 10), stuck('G-2', 10), stuck('G-3', 10)];
    const packed = buildView(wide).ice;
    expect(packed.cards.map(label)).toEqual(['A-1', 'A-2', 'A-3', 'A-4', 'A-5', 'A-6', 'A-7']);
    expect(packed.rest.map((t) => t.key)).toEqual(['G-1', 'G-2', 'G-3']);
  });

  it('shows no question when the ice is empty', () => {
    const recap = day();
    recap.frozen = [];
    recap.frozenOverflow = [];
    expect(buildView(recap).ice).toMatchObject({ count: 0, cards: [], question: undefined });
  });
});

describe('new and parked', () => {
  it('lists every new ticket and keeps the To Do backlog to a count', () => {
    const { groups, parked, count } = buildView(day()).fresh;
    expect(groups.reduce((sum, g) => sum + g.n, 0)).toBe(count);
    expect(groups[0]).toMatchObject({ keys: 'BIKE-453 – BIKE-457', who: 'Emeka' });
    expect(groups[0].tickets).toHaveLength(5);
    expect(groups[0].tickets[0]).toEqual({ key: 'BIKE-453', url: 'https://example.atlassian.net/browse/BIKE-453' });
    expect(parked[1].tickets).toEqual([]);
    expect(parked[1].rest).toEqual([]);
  });

  it('shows the first four tickets on hold and folds the rest into "+ N more"', () => {
    const [onHold] = buildView(day()).fresh.parked;
    expect(onHold.tickets).toHaveLength(4);
    expect(onHold.rest).toHaveLength(2);
    expect([...onHold.tickets, ...onHold.rest].length).toBe(onHold.count);

    const recap = day();
    recap.parked[0].tickets = recap.parked[0].tickets.slice(0, 4);
    recap.parked[0].count = 4;
    expect(buildView(recap).fresh.parked[0].rest).toEqual([]);
  });
});

describe('formatting', () => {
  it('formats the date the way the page shows it', () => {
    expect(formatDate('2026-11-27')).toBe('Friday 27 Nov 2026');
  });

  it('shortens runs of three or more ticket keys', () => {
    expect(compactKeys(['A-1', 'A-2', 'A-3', 'A-7', 'B-8', 'B-9'])).toBe('A-1 – A-3, A-7, B-8, B-9');
  });
});
