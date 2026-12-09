import { z } from 'zod';

// The recap document is the contract between whatever collects the data and the page that draws it.

const ticketRef = z.object({ key: z.string().min(1), url: z.url() });

const item = z.object({
  // Fixed category; drives the pill colour.
  state: z.enum(['done', 'merged', 'opened', 'in_progress', 'in_review', 'reopened']),
  // The team's own status name when it differs from the category, e.g. "On staging".
  statusLabel: z.string().min(1).optional(),
  // A row may cover several tickets. Each can say what it did on its own; `summary` is the row's one line.
  tickets: z.array(ticketRef.extend({ summary: z.string().min(1).optional() })),
  summary: z.string().min(1),
  prCount: z.number().int().nonnegative().optional(),
});

// A title short enough to sit on a card without being cut; the routine writes it that short.
const TITLE_MAX = 40;
// `unblocks` counts the unfinished tickets this one has a "blocks" link to, so a review that frees
// other work can say so.
const unblocks = z.number().int().nonnegative().optional();
const personReview = z.object({ key: z.string().min(1), title: z.string().min(1).max(TITLE_MAX), workingDays: z.number().int().nonnegative(), unblocks });
// One review from the previous working day. The extra fields say what it did, so the step can name
// it: whether it approved or asked for changes, whether the pull request was merged after it, and
// whether it came within a working day of the pull request being ready.
const reviewCredit = z.object({
  name: z.string().min(1),
  key: z.string().min(1),
  verdict: z.enum(['approved', 'changes-requested']).optional(),
  merged: z.boolean().optional(),
  withinADay: z.boolean().optional(),
  unblocks,
});

const person = z.object({
  personId: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1).optional(),
  // An empty list means nothing changed status; the page shows a neutral prompt.
  items: z.array(item),
  reviewsGiven: z.array(z.object({ forPersonId: z.string().min(1), count: z.number().int().positive() })),
  // Their side of the review queue, written out for their own step. First names only. Absent in older
  // files, where the step falls back to the day's `reviews` list.
  // Tickets waiting on this person. The title and the author's name share one line of 40 characters.
  toReview: z
    .array(personReview.extend({ author: z.string().min(1) }).refine((r) => `${r.title} · ${r.author}'s PR`.length <= TITLE_MAX, { message: `title and author together are over ${TITLE_MAX} characters` }))
    .optional(),
  // Their own pull requests still waiting on somebody.
  waiting: z.array(personReview.extend({ state: z.enum(['no-reviewer', 'in-review']) })).optional(),
  // Approvals and change requests from the previous working day, in both directions.
  reviewedFor: z.array(reviewCredit).optional(),
  reviewedBy: z.array(reviewCredit).optional(),
  kudosReceived: z.array(z.object({ fromPersonId: z.string().min(1), label: z.string().min(1), note: z.string().optional() })),
});

const frozenTicket = ticketRef.extend({
  kind: z.enum(['stuck', 'blocker']),
  daysStale: z.number().int().min(7),
  // "7+ days" when the exact age is unknown.
  daysAtLeast: z.boolean().optional(),
  // Absent means nobody is on it.
  assigneeId: z.string().min(1).optional(),
  blocks: z.array(ticketRef).optional(),
  blockedBy: z.array(ticketRef).optional(),
  // Entered the ice, or moved up a tier, since the previous recap.
  change: z.enum(['new', 'thicker']).optional(),
  // The day its clock started: the last status change. Tickets with the same date may share a cause.
  frozeOn: z.iso.date().optional(),
  // Its open pull request. null: it has none. Absent: not known (written before this field existed).
  pr: z
    .object({
      number: z.number().int().positive(),
      // waiting-review: nobody has reviewed it yet. open-comments: review comments still unresolved.
      state: z.enum(['none', 'waiting-review', 'open-comments']),
      openComments: z.number().int().positive().optional(),
    })
    .nullable()
    .optional(),
});

const parkedGroup = z.object({
  kind: z.enum(['on_hold', 'waiting_todo']),
  count: z.number().int().nonnegative(),
  // All of them for on hold, the oldest few for the To Do backlog.
  tickets: z.array(ticketRef.extend({ assigneeName: z.string().optional() })),
  nudge: z.string().optional(),
});

const alert = z.object({
  kind: z.enum(['reopened', 'changes_requested']),
  tickets: z.array(ticketRef).min(1),
  prNumber: z.number().int().positive().optional(),
  note: z.string().optional(),
});

// A ticket waiting for a code review. The team marks this on the board, not on the pull request.
const review = ticketRef.extend({
  summary: z.string().min(1),
  // Who opened the pull request; absent when that person is not on the team.
  authorId: z.string().min(1).optional(),
  // Who took the review. Absent means nobody has: it needs a reviewer.
  reviewerId: z.string().min(1).optional(),
  // Whole working days it had already waited before the day covered by this recap.
  waitingDays: z.number().int().nonnegative(),
});

const count = z.number().int().nonnegative();

export const recapSchema = z
  .object({
    workspaceId: z.string().min(1),
    // The day the recap is presented; also the file name.
    date: z.iso.date(),
    // The activity window the recap covers.
    // `since` and `until` are the exact moments it covers: from the previous brief's run to this one,
    // so every change lands in exactly one brief. `from` and `to` are their dates. Older files have
    // dates only.
    period: z.object({
      kind: z.enum(['daily', 'season']),
      from: z.iso.date(),
      to: z.iso.date(),
      since: z.iso.datetime({ offset: true }).optional(),
      until: z.iso.datetime({ offset: true }).optional(),
    }),
    // The three GitHub numbers are absent (not zero) while GitHub is not connected.
    totals: z.object({
      ticketsCreated: count,
      ticketsDone: count,
      prsOpened: count.optional(),
      prsMerged: count.optional(),
      reviews: count.optional(),
    }),
    people: z.array(person),
    newTickets: z.array(z.object({ keys: z.array(z.string().min(1)).min(1), summary: z.string().min(1), personIds: z.array(z.string().min(1)) })),
    // Everything waiting for a review, whoever has or has not picked it up. Absent in older files.
    reviews: z.array(review).default([]),
    // Not in the ice yet, but will be within days unless somebody moves them. Absent in older files.
    freezingSoon: z.array(ticketRef.extend({ freezesOn: z.iso.date() })).default([]),
    // Stuck tickets and blockers. Only these count against the boss.
    frozen: z.array(frozenTicket),
    // Left the ice since the previous recap.
    thawed: z.array(ticketRef),
    // In the ice but not shown as cards.
    frozenOverflow: z.array(ticketRef),
    // Set aside on purpose or not started. Never counted against the boss.
    parked: z.array(parkedGroup),
    alerts: z.array(alert),
    boss: z.object({
      kind: z.enum(['long_winter', 'milestone', 'flow_goal', 'sprint_goal']),
      title: z.string().min(1),
      healthStart: count,
      healthPrevious: count,
      healthNow: count,
      clearedThisSeason: count,
    }),
  })
  .superRefine((recap, ctx) => {
    const issue = (message: string, path: PropertyKey[]) => ctx.addIssue({ code: 'custom', message, path });

    if (recap.period.from > recap.period.to) issue('period.from is after period.to', ['period']);
    const { since, until } = recap.period;
    if (since && until && Date.parse(since) >= Date.parse(until)) issue('period.since is not before period.until', ['period']);

    // The page never shows a total it cannot itemise.
    const listed = recap.newTickets.reduce((sum, group) => sum + group.keys.length, 0);
    if (listed !== recap.totals.ticketsCreated) {
      issue(`totals.ticketsCreated is ${recap.totals.ticketsCreated} but newTickets lists ${listed}`, ['totals', 'ticketsCreated']);
    }

    // A ticket is in the ice once; if it is both stuck and a blocker, it is a blocker.
    const inIce = new Set<string>();
    for (const ticket of [...recap.frozen, ...recap.frozenOverflow]) {
      if (inIce.has(ticket.key)) issue(`${ticket.key} is in the ice more than once`, ['frozen']);
      inIce.add(ticket.key);
    }
    for (const ticket of recap.thawed) {
      if (inIce.has(ticket.key)) issue(`${ticket.key} is listed as both thawed and frozen`, ['thawed']);
    }

    if (recap.boss.kind === 'long_winter' && recap.boss.healthNow !== inIce.size) {
      issue(`boss.healthNow is ${recap.boss.healthNow} but ${inIce.size} tickets are in the ice`, ['boss', 'healthNow']);
    }
    if (recap.thawed.length > recap.boss.clearedThisSeason) {
      issue('more tickets thawed since the last recap than in the whole season', ['boss', 'clearedThisSeason']);
    }

    const waiting = new Set<string>();
    for (const r of recap.reviews) {
      if (waiting.has(r.key)) issue(`${r.key} is waiting for review more than once`, ['reviews']);
      waiting.add(r.key);
      if (r.reviewerId && r.reviewerId === r.authorId) issue(`${r.key} has its author as its reviewer`, ['reviews']);
    }

    for (const t of recap.freezingSoon) {
      if (inIce.has(t.key)) issue(`${t.key} is listed as about to freeze and already frozen`, ['freezingSoon']);
      if (t.freezesOn < recap.date) issue(`${t.key} was due to freeze before this recap`, ['freezingSoon']);
    }

    const ids = new Set<string>();
    for (const p of recap.people) {
      if (ids.has(p.personId)) issue(`person ${p.personId} appears twice`, ['people']);
      ids.add(p.personId);
    }
  });

export type Recap = z.infer<typeof recapSchema>;
export type TicketRef = z.infer<typeof ticketRef>;
export type FrozenTicket = z.infer<typeof frozenTicket>;
export type ItemState = z.infer<typeof item>['state'];
