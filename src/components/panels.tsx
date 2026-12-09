import Image from 'next/image';
import type { ReactNode } from 'react';
import { avatarPath } from '@/avatar';
import type { TicketRef } from '@/recap/schema';
import type { IceGridCard, IceTicketView, PersonView, RecapView, ReviewBox, ReviewItem, UnblockedItem } from '@/recap/view';
import { ICE_SIZES, ICE_TIERS, ICE_TIER_ORDER } from '@/ice/tiers';
import { ForecastCube, IceTicket, LongWinterRow, TierLabel } from './ice';
import { StepButton } from './Stepper';
import { WinterCube } from './winter';

// The four kinds of step. All server components: they render once at build time.

// The avatars are small static SVGs from our own route, so the image optimiser is skipped. They load
// up front: panels start hidden, and a lazy image would pop in when its step is first shown.
export function Avatar({ personId, size }: { personId: string; size: number }) {
  return <Image alt="" src={avatarPath(personId)} width={size} height={size} unoptimized loading="eager" />;
}

function Column({
  tone,
  icon,
  label,
  column,
  all,
  children,
}: {
  tone: string;
  icon: ReactNode;
  label: string;
  column: { headline: string; ask: string; foot: string; rows: unknown[]; all: unknown[]; footTickets?: TicketRef[] };
  // Every row of the column, for the list that opens when not all of them fit.
  all: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card forecast-col">
      <header className={`forecast-head is-${tone}`}>
        {icon}
        <div>
          <span>{label}</span>
          {/* With more rows than fit, the headline itself opens the full list. */}
          <h3>
            {column.all.length > column.rows.length ? (
              <More id={`all-${tone}`} label={column.headline} title={column.headline} className="more see-all">
                {all}
              </More>
            ) : (
              column.headline
            )}
          </h3>
        </div>
      </header>
      <div className="forecast-body">
        <p className="forecast-ask">{column.ask}</p>
        {children}
        {column.foot && column.footTickets?.length ? (
          <div className="forecast-foot">
            <More id={`foot-${tone}`} label={column.foot} title="Back with the author" className="more foot-more">
              {column.footTickets.map((t) => (
                <p key={t.key}>
                  <Key ticket={t} />
                  <span>changes requested or reopened</span>
                </p>
              ))}
            </More>
          </div>
        ) : column.foot ? (
          <p className="forecast-foot">{column.foot}</p>
        ) : null}
      </div>
    </section>
  );
}

// Nothing is cut without a way to open it: a small list that opens over the page and closes on a
// click outside or Escape. The browser does the opening, so this needs no script.
// `keysOnly` lays a list of bare ticket numbers out side by side, so a long one needs no scrolling.
function More({ id, label, title, className = 'more', keysOnly, children }: { id: string; label: string; title: string; className?: string; keysOnly?: boolean; children: ReactNode }) {
  return (
    <>
      <button type="button" className={className} popoverTarget={id}>
        {label}
      </button>
      <div id={id} popover="auto" className="more-panel">
        <h3>{title}</h3>
        <div className={keysOnly ? 'more-list is-keys' : 'more-list'}>{children}</div>
        <button type="button" className="btn" popoverTarget={id} popoverTargetAction="hide">
          Close
        </button>
      </div>
    </>
  );
}

// How many of the ice tickets without a card are named in the foot line before the rest open as a list.
function Key({ ticket }: { ticket: TicketRef }) {
  return (
    <a href={ticket.url} target="_blank" rel="noreferrer">
      {ticket.key}
    </a>
  );
}

// Three columns, warmest first: the further right, the longer it has sat.
export function TodayPanel({ today }: { today: RecapView['today'] }) {
  const { review, warning, blockers } = today.forecast;
  return (
    <div className="today">
      <div className="forecast-title">
        <h2>Today&apos;s forecast</h2>
        <span>
          Warmest first. <span className="when-side">The further right</span>
          <span className="when-stacked">The further down</span>, the longer it has sat.
        </span>
      </div>
      <div className="forecast">
        <Column
          tone="cooling"
          icon={<ForecastCube kind="cooling" size={44} />}
          label="Cooling · Review first"
          column={review}
          all={review.all.map((r) => (
            <p key={r.key}>
              <Key ticket={r} />
              <span>{r.note}</span>
              <b>{r.unit ? `${r.waited} ${r.unit}` : r.waited}</b>
            </p>
          ))}
        >
          {review.rows.map((r) => (
            <div key={r.key} className="forecast-row">
              <span className="forecast-icon">
                <ForecastCube kind="cooling" size={30} />
              </span>
              <Key ticket={r} />
              <span className="forecast-note">{r.note}</span>
              <span className="forecast-days is-stacked">
                <b className={r.unit ? undefined : 'is-word'}>{r.waited}</b>
                {r.unit ? <span>{r.unit}</span> : null}
              </span>
            </div>
          ))}
        </Column>
        <Column
          tone="warning"
          icon={<IceTicket tier="frosted" size={46} />}
          label="Frost warning"
          column={warning}
          all={warning.all.map((r) => (
            <p key={r.key}>
              <Key ticket={r} />
              <span>freezes</span>
              <b>{r.when}</b>
            </p>
          ))}
        >
          {warning.rows.map((r) => (
            <div key={r.key} className="forecast-row">
              <span className="forecast-icon">
                <ForecastCube kind="warning" size={34} />
              </span>
              <Key ticket={r} />
              <span className="forecast-note">freezes</span>
              <span className="forecast-days">
                <b className="is-word">{r.when}</b>
              </span>
            </div>
          ))}
        </Column>
        <Column
          tone="frost"
          icon={<IceTicket tier="deep" size={46} />}
          label="Hard frost · Blockers"
          column={blockers}
          all={blockers.all.map((r) => (
            <p key={r.key}>
              <Key ticket={r} />
              <span>{r.holds}</span>
              <b>{r.days} days</b>
            </p>
          ))}
        >
          {blockers.rows.map((r) => (
            <div key={r.key} className="forecast-row">
              <span className="forecast-icon">
                <IceTicket tier={r.tier} size={36} />
              </span>
              <Key ticket={r} />
              <span className="forecast-note">{r.holds}</span>
              <span className="forecast-days">
                <b>{r.days}</b>
                <span>days</span>
              </span>
            </div>
          ))}
        </Column>
      </div>
      <section className="card boss-strip">
        <div className="boss-who">
          {today.boss.winter ? <WinterCube {...today.boss.winter} /> : null}
          <div className="boss-title">
            <span>This week&apos;s boss: {today.boss.title}</span>
            <h2>{today.boss.line}</h2>
            {today.boss.winter ? <p className="boss-mood">{today.boss.winter.line}</p> : null}
          </div>
        </div>
        <div className="boss-row">
          <LongWinterRow cubes={today.boss.cubes} tiles={today.boss.tiles} label={today.boss.legend.map((l) => l.label).join(', ')} />
        </div>
        <div className="boss-notes">
          {today.boss.notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
          <StepButton to="ice" className="totals-link">
            See the ice →
          </StepButton>
        </div>
      </section>
      <div className="totals">
        <span>{today.totals.lead}</span>
        {today.totals.parts.map((part, k) => (
          <span key={part}>
            {k > 0 ? <i>·</i> : null}
            {part}
          </span>
        ))}
        {today.lastStepHint ? (
          <StepButton to="new" className="totals-link">
            {today.lastStepHint} →
          </StepButton>
        ) : null}
      </div>
    </div>
  );
}

function TicketIcon() {
  return (
    <svg width="14" height="18" viewBox="0 0 16 20" aria-hidden="true">
      <rect x="1.2" y="1.2" width="13.6" height="17.6" rx="1.5" fill="#fff" stroke="currentColor" strokeWidth="2" />
      <rect x="2.2" y="2.2" width="11.6" height="4" fill="#ffd23f" />
      <rect x="4" y="9" width="8" height="1.8" fill="#9aa3c7" />
      <rect x="4" y="12.5" width="5" height="1.8" fill="#9aa3c7" />
    </svg>
  );
}

function UnlockIcon() {
  return (
    <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true">
      <path d="M5 9 V6 a4 4 0 0 1 7.6 -1.7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="2" y="9" width="14" height="10" rx="2" fill="#5fd9a6" stroke="currentColor" strokeWidth="2" />
      <circle cx="9" cy="14" r="1.6" fill="currentColor" />
    </svg>
  );
}

// Facts about a review, never scores: it came quickly, or other work waits on its ticket.
function UnblocksTag({ count }: { count?: number }) {
  return count ? <span className="tag-mini is-unblocks">Unblocks {count}</span> : null;
}

function ReviewLine({ item }: { item: ReviewItem }) {
  return (
    <div className="review-item">
      {item.label ? <span className="review-label">{item.label}</span> : null}
      <p>
        {item.name ? <b>{item.name}</b> : null}
        {item.ticket.url ? <Key ticket={item.ticket} /> : <b>{item.ticket.key}</b>}
        {item.who ? <span className="review-who">{item.who}</span> : null}
        {item.tag ? <span className="tag-mini is-open">{item.tag}</span> : null}
        <UnblocksTag count={item.unblocks} />
        {item.right ? <span className="review-right">{item.right}</span> : null}
      </p>
      {item.line ? <span className="review-second">{item.line}</span> : null}
    </div>
  );
}

function UnblockedLine({ item }: { item: UnblockedItem }) {
  return (
    <div className="review-item">
      <p className="unblocked-who">
        <span>
          {item.phrase} <b>{item.name}</b>
        </span>
      </p>
      <p className="unblocked-what">
        {item.ticket.url ? <Key ticket={item.ticket} /> : <b>{item.ticket.key}</b>}
        <span className="tag-row">
          <UnblocksTag count={item.unblocks} />
          {item.withinADay ? <span className="tag-mini is-quick">Within a day</span> : null}
        </span>
      </p>
      <span className="review-second">{item.note}</span>
    </div>
  );
}

// One of the three review boxes. It is always drawn, with a calm line when there is nothing in it.
function ReviewBoxCard<Item>({ id, label, icon, box, tone, render }: { id: string; label: string; icon: ReactNode; box: ReviewBox<Item>; tone?: 'yours' | 'theirs' | 'warm'; render: (item: Item, key: number) => ReactNode }) {
  const hidden = box.all.length - box.items.length;
  return (
    <div className={tone ? `turn-box is-${tone}` : 'turn-box'}>
      <span className="turn-label">
        {icon}
        {label}
      </span>
      {box.items.map(render)}
      {box.items.length === 0 ? <span className="review-empty">{box.empty}</span> : null}
      {hidden > 0 ? (
        <More id={id} label={`+ ${hidden} more`} title={label}>
          {box.all.map(render)}
        </More>
      ) : null}
    </div>
  );
}

// One person tells their day top to bottom: reviews first, then what moved, then what has gone quiet.
// A section with nothing in it is left out.
export function PersonPanel({ person }: { person: PersonView }) {
  const { reviews, hand } = person;
  return (
    <div className="card turn">
      <div className="turn-who">
        <div className="avatar-tile">
          <Avatar personId={person.id} size={188} />
        </div>
        <h2>{person.name}</h2>
        {person.role ? <span className="tag-mini is-role">{person.role}</span> : null}
      </div>
      <div className="turn-body">
        <section>
          <h3 className="section is-review">
            <ForecastCube kind="cooling" size={22} />
            Review first
          </h3>
          <div className="turn-boxes">
            <ReviewBoxCard
              id={`to-review-${person.id}`}
              label="To review"
              icon={<ForecastCube kind="cooling" size={18} />}
              box={reviews.toReview}
              tone={reviews.toReview.yours ? 'yours' : undefined}
              render={(item, k) => <ReviewLine key={k} item={item} />}
            />
            <ReviewBoxCard id={`waiting-${person.id}`} label="Your PRs" icon={<TicketIcon />} box={reviews.waiting} tone="theirs" render={(item, k) => <ReviewLine key={k} item={item} />} />
            <ReviewBoxCard
              id={`unblocked-${person.id}`}
              label="Unblocked"
              icon={<UnlockIcon />}
              box={reviews.unblocked}
              tone={reviews.unblocked.warm ? 'warm' : undefined}
              render={(item, k) => <UnblockedLine key={k} item={item} />}
            />
          </div>
        </section>
        {person.rows.length > 0 ? (
          <section>
            <h3 className="section is-moved">Moved since the last brief</h3>
            <div className={person.compact ? 'turn-rows is-compact' : 'turn-rows'}>
              {person.rows.map((row, k) => {
                const shown = row.tickets.slice(0, person.compact ? 1 : 3);
                const hidden = row.tickets.length - shown.length;
                return (
                  <div key={k} className="turn-row">
                    <span className="turn-status">
                      <span className={`tag status tone-${row.tone}`}>{row.status}</span>
                    </span>
                    <div>
                      <div className="turn-keys">
                        {shown.map((t) => (
                          <Key key={t.key} ticket={t} />
                        ))}
                        {row.thawed ? <span className="tag-mini is-thawed">Thawed</span> : null}
                        {hidden > 0 ? (
                          <More id={`moved-${person.id}-${k}`} label={`+ ${hidden} more`} title={`${row.status}: ${row.tickets.length} tickets`}>
                            {/* One line per ticket. Without a line of its own, the row's line is shown once above. */}
                            {row.tickets.every((t) => t.note) ? null : <p className="more-lead">{row.text}</p>}
                            {row.tickets.map((t) => (
                              <p key={t.key}>
                                <Key ticket={t} />
                                <span>{t.note}</span>
                              </p>
                            ))}
                          </More>
                        ) : null}
                      </div>
                      <span className="turn-text" title={row.text}>
                        {row.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="dashed quiet">
            <strong>Nothing changed status on the board.</strong>
            <span>The board only sees ticket and PR moves. Over to you: what are you on today?</span>
          </div>
        )}
        {hand.items.length === 0 && hand.more ? (
          <StepButton to="ice" className="more turn-more">
            {hand.more}
          </StepButton>
        ) : null}
        {hand.items.length > 0 ? (
          <section>
            <h3 className="section is-quiet">Could use a hand</h3>
            {/* No ice drawing next to a person: a ticket that has not moved is plain text here. */}
            {hand.items.map((t) => (
              <p key={t.key} className="turn-quiet">
                <Key ticket={t} />
                <span>
                  {t.line} {t.ask}
                </span>
              </p>
            ))}
            {hand.more ? (
              <StepButton to="ice" className="more turn-more">
                {hand.more}
              </StepButton>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}

// One ticket on an ice card: its days, its key with any chips, and the note.
function IceFacts({ ticket, small = false }: { ticket: IceTicketView; small?: boolean }) {
  const newToday = <span className="tag tone-change">New today</span>;
  // Two chips beside the key would not fit a one-column card, so "New today" moves up to the days.
  const both = ticket.blocker && ticket.newToday;
  return (
    <div className="ice-facts">
      <div className={small ? 'ice-days is-small' : 'ice-days'}>
        <b>{ticket.days}</b> days
        {both ? newToday : null}
      </div>
      <div className="ice-key">
        <Key ticket={ticket} />
        {ticket.blocker ? <span className="tag tone-blocker">Blocker</span> : null}
        {ticket.newToday && !both ? newToday : null}
      </div>
      {ticket.note ? <p>{ticket.note}</p> : null}
    </div>
  );
}

function FreesArrow() {
  return (
    <span className="ice-frees">
      <svg width="34" height="18" viewBox="0 0 34 18" aria-hidden="true">
        <polyline points="2,9 30,9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <polyline points="23,3 30,9 23,15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      frees
    </span>
  );
}

function IceGridCell({ card }: { card: IceGridCard }) {
  if (card.kind === 'single') {
    return (
      <article className="ice-cell">
        <IceTicket tier={card.ticket.tier} size={ICE_SIZES.ice} />
        <IceFacts ticket={card.ticket} />
      </article>
    );
  }
  if (card.kind === 'chain') {
    return (
      <article className="ice-cell is-wide is-chain">
        <IceTicket tier={card.blocker.tier} size={ICE_SIZES.ice} />
        <IceFacts ticket={card.blocker} />
        <FreesArrow />
        <IceTicket tier={card.blocked.tier} size={ICE_SIZES.iceSmall} />
        <IceFacts ticket={card.blocked} small />
      </article>
    );
  }
  return (
    <article className="ice-cell is-wide">
      <IceTicket tier={card.tier} size={ICE_SIZES.ice} />
      <div className="ice-facts">
        <div className="ice-days">
          <b>{card.days}</b> days
        </div>
        <div className="ice-keys">
          {card.tickets.map((t) => (
            <Key key={t.key} ticket={t} />
          ))}
        </div>
        <p>{card.note}</p>
      </div>
    </article>
  );
}

export function IcePanel({ ice }: { ice: RecapView['ice'] }) {
  return (
    <div className="ice">
      <div className="ice-top">
        <div>
          <h2>Still in the ice: {ice.count}</h2>
          <p>These haven&apos;t moved for a week or more. Blockers first, then oldest.</p>
        </div>
        <div className="ice-legend">
          {ICE_TIER_ORDER.map((tier) => (
            <span key={tier}>
              <IceTicket tier={tier} size={ICE_SIZES.legend} />
              <span>
                <TierLabel tier={tier} />
                <small>{ICE_TIERS[tier].days}</small>
              </span>
            </span>
          ))}
        </div>
      </div>
      {ice.question ? (
        <div className="ice-grid">
          {ice.cards.map((card) => (
            <IceGridCell key={card.kind === 'single' ? card.ticket.key : card.kind === 'chain' ? card.blocker.key : card.tickets[0].key} card={card} />
          ))}
          <article className="ice-cell is-question">
            <span className="section">For the room</span>
            <h3>Which one can we thaw this week?</h3>
            <p>{ice.question.hint}</p>
          </article>
        </div>
      ) : (
        <p className="ice-empty">Nothing is in the ice.</p>
      )}
      <div className="ice-foot">
        {ice.rest.length > 0 ? (
          <span className="ice-rest">
            <b>+ {ice.rest.length} more:</b>
            {ice.rest.map((t) => (
              <Key key={t.key} ticket={t} />
            ))}
          </span>
        ) : null}
        {ice.parkedLine ? (
          <span className="ice-parked">
            <b>Parked, not counted:</b> {ice.parkedLine}
          </span>
        ) : null}
        {ice.parkedLine ? (
          <StepButton to="new" className="totals-link">
            See parked →
          </StepButton>
        ) : null}
      </div>
    </div>
  );
}

export function NewPanel({ fresh }: { fresh: RecapView['fresh'] }) {
  return (
    <div className="fresh">
      <div className="card">
        <h2>New tickets: {fresh.count}</h2>
        {fresh.groups.map((group) => (
          <div key={group.keys} className="line">
            <b className="count">{group.n}</b>
            <div>
              {group.tickets.length > 0 ? (
                <strong>
                  <More id={`new-${group.tickets[0].key}`} label={group.keys} title={group.text} className="more new-keys" keysOnly>
                    {group.tickets.map((t) => (
                      <p key={t.key}>
                        <Key ticket={t} />
                      </p>
                    ))}
                  </More>
                </strong>
              ) : (
                <strong>{group.keys}</strong>
              )}
              <span>
                {group.text}
                {group.who ? <span className="muted"> · {group.who}</span> : null}
              </span>
            </div>
          </div>
        ))}
        {fresh.groups.length === 0 ? <p className="muted">No new tickets since the last brief.</p> : null}
      </div>
      <div className="card">
        <h2>Parked, not frozen</h2>
        <p className="muted">Set aside on purpose or not started yet. These do not count against the boss.</p>
        {fresh.parked.map((group) => (
          <div key={group.title} className="line">
            <b className="count">{group.count}</b>
            <div>
              <strong>{group.title}</strong>
              {group.tickets.length > 0 ? (
                <span className="parked-keys">
                  {group.tickets.map((t) => (
                    <Key key={t.key} ticket={t} />
                  ))}
                  {group.rest.length > 0 ? (
                    <More id="parked-rest" label={`+ ${group.rest.length} more`} title={`${group.count} ${group.title}`} keysOnly>
                      {[...group.tickets, ...group.rest].map((t) => (
                        <p key={t.key}>
                          <Key ticket={t} />
                        </p>
                      ))}
                    </More>
                  ) : null}
                </span>
              ) : (
                <span className="muted">{group.note}</span>
              )}
              {group.nudge ? <span>{group.nudge}</span> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
