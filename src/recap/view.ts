import { tierForDays, type CubeVariant, type IceTier } from '@/ice/tiers';
import type { FrozenTicket, ItemState, Recap, TicketRef } from './schema';

// Turns a recap document into exactly what the page shows. Every page rule lives here, so the
// components only lay things out.

// The schema only lets tickets of 7+ days into the ice, so there is always a tier.
const tierOf = (daysStale: number): IceTier => tierForDays(daysStale) ?? 'frosted';

// Yellow ('back', 'change') is kept for what came back or changed today.
export type Tone = 'done' | 'merged' | 'opened' | 'progress' | 'review' | 'back' | 'blocker' | 'plain' | 'change';

const STATES: Record<ItemState, { label: string; tone: Tone }> = {
  done: { label: 'Done', tone: 'done' },
  merged: { label: 'Merged', tone: 'merged' },
  opened: { label: 'Opened', tone: 'opened' },
  in_progress: { label: 'In progress', tone: 'progress' },
  in_review: { label: 'In review', tone: 'review' },
  reopened: { label: 'Reopened', tone: 'back' },
};

const MAX_BLOCKERS_ON_TODAY = 3;
const FORECAST_ROWS = 3;
// A review should start within one working day; past that it is cooling.
const REVIEW_TARGET_DAYS = 1;
// The ice step's grid: 3 columns by 3 rows, the last cell kept for the question to the room.
const ICE_COLUMNS = 3;
const ICE_ROWS = 3;
// Tickets that froze on the same day form one card from this many.
const ICE_GROUP_MIN = 3;
// A teammate's step in rough px: the space beside the avatar, then the height of each kind of line.
const STEP_HEIGHT = 470;
const SECTION = 38;
const GAP = 14;
const LINE = 36;
const TWO_LINES = 56;
const HAND_LINE = 48;
const MORE = 26;
const ROOMY_ROWS = 4;
// Inside a review box: its padding and label, a line of text, the rule between two items.
const BOX_CHROME = 54;
const BOX_TEXT = 22;
const BOX_RULE = 15;
const BOX_ITEMS = 2;
// Roughly how many characters fit on one line of a review box.
const BOX_CHARS = 31;
// How dates are written: "Friday 27 Nov 2026". The page's wording is English, so this is the one
// place to change.
const DATE_LOCALE = 'en-GB';
// The order a person tells their day in.
const STORY_ORDER: Tone[] = ['done', 'merged', 'review', 'opened', 'progress', 'back'];

export type BlockerRow = TicketRef & { tier: IceTier; days: string; marker?: 'New today' | 'Thicker today'; blocks: string; holds: string };
export type BackRow = { tickets: TicketRef[]; text: string; ask: string };
// Today is a forecast in three columns, warmest first: waiting for review, about to freeze, frozen
// and holding up other work. Each column has a headline, one question for the room and three rows.
export type ReviewRow = TicketRef & { note: 'no reviewer' | 'in review'; waited: string; unit: string };
export type WarningRow = TicketRef & { when: string };
// `rows` are the three on screen; `all` is every one, for the list that opens when there are more.
// `footTickets` are the tickets the foot line names, since that line is cut when it runs long.
type Column<Row> = { headline: string; ask: string; rows: Row[]; all: Row[]; foot: string; footTickets?: TicketRef[] };
export type PersonView = {
  id: string;
  name: string;
  role?: string;
  // What moved, finished work first. A row shows the first of its tickets; the rest open on request.
  // `thawed` marks a row whose ticket left the ice since the last brief.
  rows: Array<{ status: string; tone: Tone; tickets: Array<TicketRef & { note: string }>; text: string; thawed: boolean }>;
  // A full step draws each row on one line, so it still fits one screen.
  compact: boolean;
  // Reviews first, always as three boxes: what waits on them, what of theirs waits, and yesterday's
  // reviews in both directions. A box shows `items`; `all` is the full list, opened from "+ N more".
  reviews: { toReview: ReviewBox & { yours: boolean }; waiting: ReviewBox; unblocked: ReviewBox<UnblockedItem> & { warm: boolean } };
  // Their stuck tickets, named only here.
  // `more` is set when the step has no room for all of them; with no room at all, only `more` shows.
  hand: { items: Array<TicketRef & { line: string; ask: string }>; more: string };
};
// One entry of a review box: a label line above, a ticket with something beside it,
// and a quieter second line.
// `unblocks` is how many unfinished tickets wait on this one; 0 shows nothing.
// `who` names the other person beside the key; `tag` marks a pull request nobody has taken yet.
export type ReviewItem = { label?: string; name?: string; ticket: TicketRef; who?: string; tag?: string; right?: string; line?: string; unblocks?: number };
// A review from yesterday, as facts only: who was involved, the ticket, and what happened after.
// Nobody is quoted. `withinADay` marks the habit worth seeing, a review picked up within a working day.
export type UnblockedItem = { phrase: string; name: string; ticket: TicketRef; note: string; withinADay: boolean; unblocks: number };
export type ReviewBox<Item = ReviewItem> = { items: Item[]; all: Item[]; empty: string };
// One ticket on the ice step. No names: the note says only whether anyone is on it and where its PR is.
export type IceTicketView = TicketRef & { days: string; tier: IceTier; blocker: boolean; newToday: boolean; note: string };
// A card in the ice grid. A chain (a blocker and the frozen ticket it holds up) and a group (tickets
// that froze on the same day) take two columns.
export type IceGridCard =
  | { kind: 'single'; ticket: IceTicketView }
  | { kind: 'chain'; blocker: IceTicketView; blocked: IceTicketView }
  | { kind: 'group'; days: string; tier: IceTier; tickets: TicketRef[]; note: string };

export type RecapView = {
  date: string;
  title: string;
  today: {
    ask: string;
    hint: string;
    forecast: { review: Column<ReviewRow>; warning: Column<WarningRow>; blockers: Column<BlockerRow> };
    blockers: BlockerRow[];
    back?: BackRow;
    boss: {
      title: string;
      headline: string;
      // How the count compares with the previous brief.
      change: string;
      // The two as one line, and what changed since the previous brief, for the strip under the forecast.
      line: string;
      notes: string[];
      // The winter as one ice cube. Its thickness is how much of the week's starting ice is left (`tier`, and
      // yesterday's as `was`); the day's change and any thaw add motion on top.
      winter?: { tier: WinterTier; was: WinterTier; change: WinterChange; thawed: boolean; line: string };
      // One cube per ticket in the ice, blockers first; one tile per ticket thawed this season.
      cubes: Array<{ variant: CubeVariant; frozeToday: boolean }>;
      tiles: Array<{ fresh: boolean }>;
      // Explains the row. The entries for what changed since the previous brief name the tickets.
      legend: Array<{ swatch: 'blocker' | 'stuck' | 'fresh' | 'thawed' | 'earlier'; label: string; tickets?: string }>;
    };
    // One quiet line: "Since Friday:" then the parts.
    totals: { lead: string; parts: string[] };
    // The last step is easy to skip, so Today points at it when there is something new.
    lastStepHint: string;
  };
  people: PersonView[];
  // `rest` are the tickets in the ice that have no card.
  // `rest` are the tickets in the ice that did not fit the grid. `question` is absent when the ice is empty.
  ice: { count: number; cards: IceGridCard[]; question?: { hint: string }; rest: TicketRef[]; parkedLine: string };
  fresh: {
    count: number;
    // `tickets` is every ticket of the group, for the list that opens from its keys.
    groups: Array<{ n: number; keys: string; tickets: TicketRef[]; text: string; who: string }>;
    // `tickets` are listed as links; a group shown as a count only has a `note` instead.
    // On hold shows its first few tickets; `rest` opens from a "+ N more" so the step fits one screen.
    parked: Array<{ count: number; title: string; tickets: TicketRef[]; rest: TicketRef[]; note: string; nudge: string }>;
  };
};

const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const keys = (tickets: TicketRef[]) => tickets.map((t) => t.key).join(', ');
const daysLabel = (t: FrozenTicket) => (t.daysAtLeast ? `${t.daysStale}+` : String(t.daysStale));

export function formatDate(date: string): string {
  const text = new Intl.DateTimeFormat(DATE_LOCALE, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  return text.replaceAll(',', '');
}

// "DEMO-905, DEMO-906, DEMO-907" reads better as "DEMO-905 – DEMO-907".
export function compactKeys(list: string[]): string {
  const parsed = list.map((key) => /^(.*-)(\d+)$/.exec(key));
  const out: string[] = [];
  for (let i = 0; i < list.length; ) {
    let j = i;
    const start = parsed[i];
    while (start && parsed[j + 1] && parsed[j + 1]![1] === start[1] && Number(parsed[j + 1]![2]) === Number(parsed[j]![2]) + 1) j++;
    out.push(j - i >= 2 ? `${list[i]} – ${list[j]}` : list.slice(i, j + 1).join(', '));
    i = j + 1;
  }
  return out.join(', ');
}

// Blockers first because they hold up other work; within a group, the oldest first.
// How the page refers to the previous brief: "yesterday" on a normal day, "Friday" on a Monday.
export function previousLabel(date: string, previous?: string): string {
  if (!previous) return 'the last brief';
  const day = 24 * 60 * 60 * 1000;
  const gap = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${previous}T00:00:00Z`)) / day);
  if (gap === 1) return 'yesterday';
  if (gap > 1 && gap < 7) return new Intl.DateTimeFormat(DATE_LOCALE, { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${previous}T00:00:00Z`));
  return 'the last brief';
}

const isCooling = (r: Recap['reviews'][number]) => r.waitingDays >= REVIEW_TARGET_DAYS;
// Cooling first and longest first; among the rest, the ones nobody has picked up.
const reviewOrder = (a: Recap['reviews'][number], b: Recap['reviews'][number]) => b.waitingDays - a.waitingDays || Number(Boolean(a.reviewerId)) - Number(Boolean(b.reviewerId));

// A review that came back with changes requested is with its author again, not waiting on a reviewer.
function waitingReviews(recap: Recap): Recap['reviews'] {
  const returned = new Set(recap.alerts.filter((a) => a.kind === 'changes_requested').flatMap((a) => a.tickets.map((t) => t.key)));
  return recap.reviews.filter((r) => !returned.has(r.key)).toSorted(reviewOrder);
}

function reviewColumn(recap: Recap): Column<ReviewRow> {
  const waiting = waitingReviews(recap);
  const open = waiting.filter((r) => !r.reviewerId).length;
  const back = recap.alerts.flatMap((a) => a.tickets);
  // Review rows never name the reviewer: only whether somebody has taken it.
  const all: ReviewRow[] = waiting.map((r) => ({
    key: r.key,
    url: r.url,
    note: r.reviewerId ? 'in review' : 'no reviewer',
    waited: isCooling(r) ? String(r.waitingDays) : 'today',
    unit: isCooling(r) ? (r.waitingDays === 1 ? 'working day' : 'working days') : '',
  }));
  return {
    headline: waiting.length === 0 ? 'Nothing waiting for review' : `${waiting.length} waiting for review`,
    ask: waiting.length === 0 ? 'Reviews are up to date.' : open === 0 ? 'Each has a reviewer. Which can be finished today?' : `${open} ${open === 1 ? 'needs' : 'need'} a reviewer. Who can take one?`,
    rows: all.slice(0, FORECAST_ROWS),
    all,
    foot: back.length > 0 ? `Back with the author: ${keys(back)}` : '',
    footTickets: back,
  };
}

function warningColumn(recap: Recap): Column<WarningRow> {
  const soon = recap.freezingSoon.toSorted((a, b) => a.freezesOn.localeCompare(b.freezesOn));
  const day = 24 * 60 * 60 * 1000;
  const when = (date: string) => {
    const gap = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${recap.date}T00:00:00Z`)) / day);
    return gap <= 0 ? 'today' : gap === 1 ? 'tomorrow' : new Intl.DateTimeFormat(DATE_LOCALE, { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  };
  const hidden = soon.length - FORECAST_ROWS;
  const rows: WarningRow[] = soon.map((t) => ({ key: t.key, url: t.url, when: when(t.freezesOn) }));
  return {
    headline: soon.length === 0 ? 'Nothing about to freeze' : `${soon.length} about to freeze`,
    ask: soon.length === 0 ? 'Everything in progress has moved this week.' : `One move keeps ${soon.length === 1 ? 'it' : 'each'} out of the ice. Any quick wins?`,
    rows: rows.slice(0, FORECAST_ROWS),
    all: rows,
    foot: soon.length === 0 ? '' : hidden > 0 ? `+ ${hidden} more. Any move resets the clock.` : 'Any move resets the clock.',
  };
}

function attention(recap: Recap, since: string): Pick<RecapView['today'], 'ask' | 'hint' | 'blockers' | 'back' | 'forecast'> {
  const all = recap.frozen.filter((t) => t.kind === 'blocker').toSorted((a, b) => (b.blocks?.length ?? 0) - (a.blocks?.length ?? 0) || b.daysStale - a.daysStale);
  // Blocker rows never name an assignee or reporter.
  const everyBlocker: BlockerRow[] = all.map((t) => ({
    key: t.key,
    url: t.url,
    tier: tierOf(t.daysStale),
    days: daysLabel(t),
    marker: t.change === 'new' ? 'New today' : t.change === 'thicker' ? 'Thicker today' : undefined,
    blocks: t.blocks?.length ? `Blocks ${keys(t.blocks)}` : 'Marked as a blocker',
    holds: t.blocks?.length ? `blocks ${t.blocks.length}` : 'blocker',
  }));

  const blockers = everyBlocker.slice(0, MAX_BLOCKERS_ON_TODAY);

  // Everything that came back is one row, however many alerts there are.
  let back: BackRow | undefined;
  if (recap.alerts.length > 0) {
    const reopened = recap.alerts.filter((a) => a.kind === 'reopened').flatMap((a) => a.tickets);
    const changes = recap.alerts.filter((a) => a.kind === 'changes_requested');
    const requested = changes.flatMap((a) => a.tickets);
    // One short phrase after the keys, so the row stays on one line.
    const what = requested.length === 0 ? 'reopened' : reopened.length === 0 ? 'changes requested' : 'came back';
    back = { tickets: [...reopened, ...requested], text: `${what} since ${since}`, ask: 'Is it clear what is still missing?' };
  }

  const unowned = all.filter((t) => !t.assigneeId).length;
  const ask =
    all.length === 0
      ? back ? 'No blockers today.' : 'Nothing needs attention today.'
      : unowned === all.length
        ? `${plural(all.length, 'blocker')} nobody is on yet. Who can pick one up today?`
        : `${plural(all.length, 'blocker')} holding up other work. What do they need today?`;
  const hidden = all.length - blockers.length;
  const held = new Set(all.flatMap((t) => (t.blocks ?? []).map((b) => b.key))).size;
  const owned = recap.frozen.filter((t) => t.kind === 'stuck' && t.assigneeId).length;
  const column: Column<BlockerRow> = {
    headline: all.length === 0 ? 'No blockers' : unowned === all.length ? `${all.length} nobody is on yet` : plural(all.length, 'blocker'),
    ask:
      all.length === 0
        ? 'Nothing frozen is holding up other work.'
        : `${all.length === 1 ? 'This holds' : 'These hold'} up ${plural(held, 'other ticket')}. ${unowned > 0 ? 'Who can pick one up?' : 'What do they need today?'}`,
    rows: blockers,
    all: everyBlocker,
    foot: [hidden > 0 ? `+ ${hidden} more blockers.` : '', owned > 0 ? `${owned} more in the ice ${owned === 1 ? 'has' : 'have'} an owner.` : ''].filter(Boolean).join(' '),
  };
  return {
    ask,
    hint: hidden > 0 ? `+ ${hidden} more on The ice step.` : '',
    blockers,
    back,
    forecast: { review: reviewColumn(recap), warning: warningColumn(recap), blockers: column },
  };
}

// How much of the week's starting ice is left decides the cube: the ice step's tiers, thickest first.
export type WinterTier = 'deep' | 'solid' | 'frozen' | 'frosted' | 'free';
export type WinterChange = 'grew' | 'same' | 'shrank';

const percentLeft = (now: number, start: number) => (start > 0 ? Math.round((now / start) * 100) : now > 0 ? 101 : 0);
const tierFor = (left: number): WinterTier => (left > 100 ? 'deep' : left > 75 ? 'solid' : left > 50 ? 'frozen' : left > 0 ? 'frosted' : 'free');

function winterLine(left: number): string {
  if (left === 0) return 'All thawed this week. Winter is over.';
  if (left > 100) return `${left - 100}% more ice than the week started with`;
  return `${100 - left}% thawed this week`;
}

function boss(recap: Recap, since: string): RecapView['today']['boss'] {
  const { healthNow, healthPrevious, clearedThisSeason } = recap.boss;
  const diff = healthNow - healthPrevious;
  const change = diff === 0 ? `Same as ${since}` : diff > 0 ? `${diff} more than ${since}` : `${-diff} fewer than ${since}`;
  const blockers = recap.frozen.filter((t) => t.kind === 'blocker');
  const frozeOver = recap.frozen.filter((t) => t.change === 'new');
  const freshFirst = (a: FrozenTicket, b: FrozenTicket) => Number(b.change === 'new') - Number(a.change === 'new');

  const cubeOf = (variant: CubeVariant) => (t: FrozenTicket) => ({ variant, frozeToday: t.change === 'new' });
  const cubes = [
    ...blockers.toSorted(freshFirst).map(cubeOf('blocker')),
    ...recap.frozen.filter((t) => t.kind === 'stuck').toSorted(freshFirst).map(cubeOf('stuck')),
    ...recap.frozenOverflow.map(() => ({ variant: 'stuck' as const, frozeToday: false })),
  ];
  const tiles = Array.from({ length: clearedThisSeason }, (_, k) => ({ fresh: k < recap.thawed.length }));

  const legend: RecapView['today']['boss']['legend'] = [
    { swatch: 'blocker', label: plural(blockers.length, 'blocker') },
    { swatch: 'stuck', label: `${healthNow - blockers.length} stuck` },
  ];
  if (frozeOver.length > 0) legend.push({ swatch: 'fresh', label: 'froze over today', tickets: keys(frozeOver) });
  if (recap.thawed.length > 0) legend.push({ swatch: 'thawed', label: `thawed since ${since}`, tickets: keys(recap.thawed) });
  if (clearedThisSeason > recap.thawed.length) legend.push({ swatch: 'earlier', label: `${clearedThisSeason - recap.thawed.length} thawed earlier this week` });

  const longWinter = recap.boss.kind === 'long_winter';
  const inIce = longWinter ? `${healthNow} in the ice` : `${healthNow} to go`;
  const notes = [frozeOver.length > 0 ? `froze today: ${keys(frozeOver)}` : '', recap.thawed.length > 0 ? `thawed: ${keys(recap.thawed)}` : ''].filter(Boolean);
  const left = percentLeft(healthNow, recap.boss.healthStart);
  const winter = longWinter
    ? {
        tier: tierFor(left),
        was: tierFor(percentLeft(healthPrevious, recap.boss.healthStart)),
        change: (diff > 0 ? 'grew' : diff < 0 ? 'shrank' : 'same') as WinterChange,
        thawed: recap.thawed.length > 0,
        line: winterLine(left),
      }
    : undefined;
  return { title: recap.boss.title, headline: inIce, change, line: `${inIce} · ${change.charAt(0).toLowerCase()}${change.slice(1)}`, notes, winter, cubes, tiles, legend };
}

// The GitHub numbers are left out, not shown as zero, when GitHub is not connected.
function totals(numbers: Recap['totals'], since: string): RecapView['today']['totals'] {
  const parts: string[] = [];
  if (numbers.prsOpened !== undefined) parts.push(plural(numbers.prsOpened, 'PR') + ' opened');
  if (numbers.prsMerged !== undefined) parts.push(`${numbers.prsMerged} merged`);
  parts.push(plural(numbers.ticketsCreated, 'new ticket'));
  parts.push(`${numbers.ticketsDone} done`);
  return { lead: `Since ${since}:`, parts };
}

// What each ticket of a row did, for the list that opens from "+ more". Older files only have the
// row's one line; when that joins one part per ticket with semicolons, the parts are matched up.
function ticketNotes(item: Recap['people'][number]['items'][number]): Array<TicketRef & { note: string }> {
  const parts = item.summary.split(/;\s+/);
  return item.tickets.map((t, k) => ({ key: t.key, url: t.url, note: t.summary ?? (parts.length === item.tickets.length ? parts[k] : '') }));
}

// Some lists come as keys only. Every ticket of a board shares one address, so it is taken from any
// ticket the recap does carry a link for.
function linker(recap: Recap): (key: string) => TicketRef {
  const known = [...recap.frozen, ...recap.thawed, ...recap.reviews, ...recap.people.flatMap((p) => p.items.flatMap((it) => it.tickets))].find((t) => t.url.endsWith(t.key));
  const base = known ? known.url.slice(0, known.url.length - known.key.length) : '';
  return (key) => ({ key, url: base ? base + key : '' });
}

// Waiting time in plain words, counted in working days.
const waitedFor = (workingDays: number) => (workingDays < 1 ? 'since this morning' : plural(workingDays, 'day'));

function reviewBoxes(
  recap: Recap,
  p: Recap['people'][number],
  link: (key: string) => TicketRef,
  names: Map<string, string>,
): { toReview: ReviewItem[]; waiting: ReviewItem[]; unblocked: UnblockedItem[] } {
  // Older files have no lists of their own for a person, so theirs are read off the day's queue.
  const queue = waitingReviews(recap);
  const toReview =
    p.toReview ?? queue.filter((r) => r.reviewerId === p.personId).map((r) => ({ key: r.key, title: r.summary, author: names.get(r.authorId ?? '') ?? '', workingDays: r.waitingDays }));
  const waiting =
    p.waiting ?? queue.filter((r) => r.authorId === p.personId).map((r) => ({ key: r.key, title: r.summary, state: r.reviewerId ? ('in-review' as const) : ('no-reviewer' as const), workingDays: r.waitingDays }));
  const oldest = <T extends { workingDays: number }>(list: T[]) => list.toSorted((a, b) => b.workingDays - a.workingDays);
  // Who has each waiting pull request is on the day's queue, not on the person's own list.
  const reviewer = new Map(queue.map((r) => [r.key, names.get(r.reviewerId ?? '')]));

  // Review work leaves nothing in "Moved", so it is shown here by what it did. Every line is something
  // the tracker recorded; the page never says anyone felt or said anything.
  const outcome = (r: NonNullable<typeof p.reviewedFor>[number], mine: boolean) =>
    r.merged ? (mine ? 'merged after your review' : 'merged after the review') : r.verdict === 'changes-requested' ? (mine ? 'you asked for changes' : 'changes requested') : r.verdict === 'approved' ? 'approved, not merged yet' : 'reviewed';
  const given: UnblockedItem[] = (p.reviewedFor ?? []).map((r) => ({ phrase: 'You reviewed for', name: r.name, ticket: link(r.key), note: outcome(r, true), withinADay: Boolean(r.withinADay), unblocks: r.unblocks ?? 0 }));
  const received: UnblockedItem[] = (p.reviewedBy ?? []).map((r) => ({ phrase: 'Reviewed by', name: r.name, ticket: link(r.key), note: outcome(r, false), withinADay: Boolean(r.withinADay), unblocks: r.unblocks ?? 0 }));
  // The quick ones lead: picking a review up within the day is the habit Review first is about.
  const quickFirst = (a: UnblockedItem, b: UnblockedItem) => Number(b.withinADay) - Number(a.withinADay);
  given.sort(quickFirst);
  received.sort(quickFirst);
  // One of each first, so a day with both shows both.
  const unblocked = [...given.slice(0, 1), ...received.slice(0, 1), ...given.slice(1), ...received.slice(1)];

  return {
    // Only here, on a person's own step, does the page say whose review it is. The other person
    // sits beside the key, so the two boxes read in opposite directions: "Jonas's PR", "with Mira".
    toReview: oldest(toReview).map((r) => ({ ticket: link(r.key), who: r.author ? `${r.author}'s PR` : undefined, right: waitedFor(r.workingDays), line: r.title, unblocks: (r as { unblocks?: number }).unblocks })),
    waiting: oldest(waiting).map((r) => ({
      ticket: link(r.key),
      ...(r.state === 'in-review' ? { who: reviewer.get(r.key) ? `with ${reviewer.get(r.key)}` : 'in review' } : { tag: 'No reviewer yet' }),
      right: r.workingDays < 1 ? 'today' : plural(r.workingDays, 'day'),
      line: r.title,
    })),
    unblocked,
  };
}

// The height of a review item: its ticket line, plus a line for whatever does not fit beside the
// key, plus its second line however far that wraps.
function unblockedHeight(item: UnblockedItem): number {
  const tags = (item.withinADay ? 14 : 0) + (item.unblocks > 0 ? 13 : 0);
  const who = item.phrase.length + 1 + item.name.length + tags > BOX_CHARS ? 2 : 1;
  const what = Math.ceil((item.ticket.key.length + 1 + item.note.length) / BOX_CHARS);
  // The name is set larger than the rest of the box.
  return (who + what) * BOX_TEXT + 10;
}

function itemHeight(item: ReviewItem): number {
  const beside = (item.who ? item.who.length + 1 : 0) + (item.tag ? item.tag.length + 3 : 0) + (item.right?.length ?? 0) + (item.unblocks ? 13 : 0);
  const besideKey = beside > 0 && item.ticket.key.length + beside > BOX_CHARS - 4 ? 1 : 0;
  const second = item.line ? Math.ceil(item.line.length / BOX_CHARS) : 0;
  return (1 + besideKey + second + (item.label ? 1 : 0)) * BOX_TEXT + 4;
}

function people(recap: Recap): PersonView[] {
  const names = new Map(recap.people.map((p) => [p.personId, p.name]));
  const unowned = new Set(recap.frozen.filter((t) => !t.assigneeId).map((t) => t.key));
  const handByPerson = Map.groupBy(recap.frozen.filter((t) => t.assigneeId), (t) => t.assigneeId!);
  const link = linker(recap);

  const thawed = new Set(recap.thawed.map((t) => t.key));

  return recap.people.map((p) => {
    const rows = p.items
      .map((it) => ({ status: it.statusLabel ?? STATES[it.state].label, tone: STATES[it.state].tone, tickets: ticketNotes(it), text: it.summary, thawed: it.tickets.some((t) => thawed.has(t.key)) }))
      .toSorted((a, b) => STORY_ORDER.indexOf(a.tone) - STORY_ORDER.indexOf(b.tone));
    const stuck = (handByPerson.get(p.personId) ?? []).toSorted((a, b) => b.daysStale - a.daysStale);
    const lists = reviewBoxes(recap, p, link, names);

    // One screen, in rough px. The three review boxes are as tall as the fullest one. What moved
    // always shows in full. When the two do not fit together, rows go to one line each, and then the
    // boxes go from two items to one. The stuck tickets take what is left.
    const boxHeight = <Item>(list: Item[], shown: number, height: (item: Item) => number) => {
      const items = list.slice(0, shown);
      if (items.length === 0) return BOX_TEXT + 6;
      return items.reduce((sum, item) => sum + height(item), 0) + (items.length - 1) * BOX_RULE + (list.length > shown ? MORE : 0);
    };
    const reviewHeight = (shown: number) =>
      SECTION - 8 + BOX_CHROME + Math.max(boxHeight(lists.toReview, shown, itemHeight), boxHeight(lists.waiting, shown, itemHeight), boxHeight(lists.unblocked, shown, unblockedHeight));
    const movedHeight = (compact: boolean) => (rows.length > 0 ? SECTION + rows.length * (compact ? LINE : TWO_LINES) : 96);
    // With no room for a row, the stuck tickets shrink to one line pointing at the ice.
    const handFloor = stuck.length > 0 ? GAP + MORE : 0;
    const fits = (shown: number, compact: boolean) => reviewHeight(shown) + GAP + movedHeight(compact) + handFloor <= STEP_HEIGHT;

    const compact = rows.length > ROOMY_ROWS || !fits(BOX_ITEMS, false);
    const shown = fits(BOX_ITEMS, compact) ? BOX_ITEMS : 1;
    const handFree = STEP_HEIGHT - reviewHeight(shown) - GAP - movedHeight(compact) - GAP - SECTION;
    const handShown = stuck.length * HAND_LINE <= handFree ? stuck.length : Math.max(0, Math.floor((handFree - MORE) / HAND_LINE));
    const box = <Item>(list: Item[], empty: string): ReviewBox<Item> => ({ items: list.slice(0, shown), all: list, empty });

    return {
      id: p.personId,
      name: p.name,
      role: p.role,
      rows,
      compact,
      reviews: {
        toReview: { ...box(lists.toReview, 'Nothing to review today.'), yours: lists.toReview.length > 0 },
        waiting: box(lists.waiting, 'Nothing waiting.'),
        unblocked: { ...box(lists.unblocked, 'No reviews either way yesterday.'), warm: lists.unblocked.length > 0 },
      },
      hand: {
        items: stuck.slice(0, handShown).map((t) => {
          const blockedBy = t.blockedBy ?? [];
          return blockedBy.length > 0
            ? { key: t.key, url: t.url, line: `is waiting on ${keys(blockedBy)}.`, ask: blockedBy.every((w) => unowned.has(w.key)) ? 'Nobody is on that yet.' : 'Can it be unblocked?' }
            : { key: t.key, url: t.url, line: `has not moved for ${daysLabel(t)} days.`, ask: 'Is anything in the way?' };
        }),
        more: stuck.length > handShown ? (handShown === 0 ? `${plural(stuck.length, 'stuck ticket')} of yours ${stuck.length === 1 ? 'is' : 'are'} on The ice step.` : `+ ${stuck.length - handShown} more of yours on The ice step.`) : '',
      },
    };
  });
}

// The ice note, first rule that applies. No names: only whether anyone is on it and where its PR is.
// A ticket written before PRs were recorded (`pr` absent) only says when nobody is on it.
export function iceNote(t: FrozenTicket): string {
  if (t.pr === undefined) return t.assigneeId ? '' : 'Nobody is on it.';
  if (t.pr === null) return t.assigneeId ? 'No PR yet.' : 'No PR yet. Nobody is on it.';
  if (t.pr.state === 'waiting-review') return `PR ${t.pr.number} waiting for review.`;
  if (t.pr.state === 'open-comments') {
    const n = t.pr.openComments ?? 1;
    return `PR ${t.pr.number} has ${n} open comment${n === 1 ? '' : 's'}.`;
  }
  return '';
}

// The day a ticket's clock started. Older briefs have no `frozeOn`; their age gives the same day.
function frozeOnOf(t: FrozenTicket, date: string): string {
  if (t.frozeOn) return t.frozeOn;
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - t.daysStale);
  return day.toISOString().slice(0, 10);
}

const shortDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(DATE_LOCALE, { day: 'numeric', month: 'short', timeZone: 'UTC' });

type Placed = { card: IceGridCard; age: number; span: 1 | 2; keys: TicketRef[] };

function ice(recap: Recap): RecapView['ice'] {
  const ticketView = (t: FrozenTicket, note = iceNote(t)): IceTicketView => ({
    key: t.key,
    url: t.url,
    days: daysLabel(t),
    tier: tierOf(t.daysStale),
    blocker: t.kind === 'blocker',
    newToday: t.change === 'new',
    note,
  });
  const ref = (t: FrozenTicket): TicketRef => ({ key: t.key, url: t.url });
  const oldestFirst = (a: Placed, b: Placed) => b.age - a.age || a.keys[0].key.localeCompare(b.keys[0].key);
  const byKey = new Map(recap.frozen.map((t) => [t.key, t]));
  const used = new Set<string>();

  // Chains: a blocker and the first ticket it holds up that is also in the ice (and not a blocker itself).
  const blockers = recap.frozen.filter((t) => t.kind === 'blocker').toSorted((a, b) => b.daysStale - a.daysStale);
  const first: Placed[] = [];
  for (const blocker of blockers) {
    const blocked = (blocker.blocks ?? []).map((b) => byKey.get(b.key)).find((t) => t && t.kind !== 'blocker' && !used.has(t.key));
    used.add(blocker.key);
    if (blocked) {
      used.add(blocked.key);
      first.push({ card: { kind: 'chain', blocker: ticketView(blocker), blocked: ticketView(blocked, `Waits on ${blocker.key}.`) }, age: blocker.daysStale, span: 2, keys: [ref(blocker), ref(blocked)] });
    } else {
      first.push({ card: { kind: 'single', ticket: ticketView(blocker) }, age: blocker.daysStale, span: 1, keys: [ref(blocker)] });
    }
  }

  // Everything else: tickets that froze on the same day form a group once there are enough of them.
  const byDay = new Map<string, FrozenTicket[]>();
  for (const t of recap.frozen) {
    if (used.has(t.key)) continue;
    const day = frozeOnOf(t, recap.date);
    byDay.set(day, [...(byDay.get(day) ?? []), t]);
  }
  const then: Placed[] = [];
  for (const [day, tickets] of byDay) {
    if (tickets.length >= ICE_GROUP_MIN) {
      const oldest = tickets.reduce((a, b) => (b.daysStale > a.daysStale ? b : a));
      const sorted = tickets.toSorted((a, b) => a.key.localeCompare(b.key));
      then.push({
        card: { kind: 'group', days: daysLabel(oldest), tier: tierOf(oldest.daysStale), tickets: sorted.map(ref), note: `All ${tickets.length} froze on ${shortDate(day)}. Same cause?` },
        age: oldest.daysStale,
        span: 2,
        keys: sorted.map(ref),
      });
    } else {
      for (const t of tickets) then.push({ card: { kind: 'single', ticket: ticketView(t) }, age: t.daysStale, span: 1, keys: [ref(t)] });
    }
  }
  const ordered = [...first.toSorted(oldestFirst), ...then.toSorted(oldestFirst)];

  // Fill the grid row by row, keeping its last cell for the question. A wide card that will not fit
  // the rest of a row starts the next one. The first card that does not fit sends it and everything
  // after it to the footer.
  const cards: IceGridCard[] = [];
  const rest: TicketRef[] = [];
  let row = 0;
  let col = 0;
  for (const item of ordered) {
    let r = row;
    let c = col;
    if (c + item.span > ICE_COLUMNS) {
      r += 1;
      c = 0;
    }
    const fits = rest.length === 0 && (r < ICE_ROWS - 1 || (r === ICE_ROWS - 1 && c + item.span <= ICE_COLUMNS - 1));
    if (!fits) {
      rest.push(...item.keys);
      continue;
    }
    cards.push(item.card);
    row = r;
    col = c + item.span;
    if (col === ICE_COLUMNS) {
      row += 1;
      col = 0;
    }
  }
  rest.push(...recap.frozenOverflow);

  const chain = ordered.find((p) => p.card.kind === 'chain');
  const oldest = recap.frozen.reduce<FrozenTicket | undefined>((a, t) => (!a || t.daysStale > a.daysStale ? t : a), undefined);
  const hint = chain?.card.kind === 'chain' ? `Thawing ${chain.card.blocker.key} also frees ${chain.card.blocked.key}.` : oldest ? `The oldest is ${oldest.key} at ${daysLabel(oldest)} days.` : '';

  return {
    count: recap.frozen.length + recap.frozenOverflow.length,
    cards,
    question: recap.frozen.length > 0 ? { hint } : undefined,
    rest: rest.map((t) => ({ key: t.key, url: t.url })),
    parkedLine: recap.parked.map((g) => `${g.count} ${PARKED_TITLES[g.kind]}`).join(' · '),
  };
}

// On-hold tickets shown by key before the rest fold into "+ N more".
const PARKED_SHOWN = 4;
const PARKED_TITLES = { on_hold: 'on hold', waiting_todo: 'waiting in To Do for 14+ days' } as const;

function fresh(recap: Recap): RecapView['fresh'] {
  const names = new Map(recap.people.map((p) => [p.personId, p.name]));
  const link = linker(recap);
  return {
    count: recap.totals.ticketsCreated,
    groups: recap.newTickets.map((g) => ({
      n: g.keys.length,
      keys: compactKeys(g.keys),
      tickets: g.keys.map(link).filter((t) => t.url),
      text: g.summary,
      who: g.personIds.map((id) => names.get(id) ?? id).join(', '),
    })),
    parked: recap.parked.map((g) => {
      // The To Do backlog is a count only on daily pages.
      const all = g.kind === 'on_hold' ? g.tickets.map((t) => ({ key: t.key, url: t.url })) : [];
      return {
        count: g.count,
        title: PARKED_TITLES[g.kind],
        tickets: all.slice(0, PARKED_SHOWN),
        rest: all.slice(PARKED_SHOWN),
        note: g.kind === 'on_hold' ? '' : 'A count only on daily pages. The full list comes with the weekly sweep.',
        nudge: g.nudge ?? '',
      };
    }),
  };
}

// `previousDate` is the date of the brief before this one, when there is one.
export function buildView(recap: Recap, previousDate?: string): RecapView {
  const since = previousLabel(recap.date, previousDate);
  return {
    date: recap.date,
    title: formatDate(recap.date),
    today: {
      ...attention(recap, since),
      boss: boss(recap, since),
      totals: totals(recap.totals, since),
      lastStepHint: recap.totals.ticketsCreated > 0 ? 'New & parked is the last step' : '',
    },
    people: people(recap),
    ice: ice(recap),
    fresh: fresh(recap),
  };
}
