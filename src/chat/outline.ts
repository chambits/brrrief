import type { RecapView } from '@/recap/view';

// What the team chat message says, before any chat's own format: the day's forecast in a few lines
// and a link to the brief. It follows the Today screen's rule, so it names tickets, never people.
// Each chat kind (see kinds.ts) only decides how this is written.

export type TicketLink = { key: string; url: string };
// A line is plain text with ticket links in it.
export type Line = Array<string | TicketLink>;
export type Outline = { date: string; title: string; briefUrl: string; lead: string; sections: { header: string; lines: Line[] }[] };

export function chatOutline(view: RecapView, briefUrl: string): Outline {
  const { review, warning, blockers } = view.today.forecast;
  const { boss, totals } = view.today;

  const reviewRows: Line[] = review.rows.map((r) => [r, ` · ${r.note} · ${r.unit ? `${r.waited} ${r.unit}` : r.waited}`]);
  const warningRows: Line[] = warning.rows.map((r) => [r, ` freezes ${r.when}`]);
  const blockerRows: Line[] = blockers.rows.map((r) => [r, ` · ${r.holds} · ${r.days} days`]);
  const more = (shown: number, all: number): Line[] => (all > shown ? [[`+ ${all - shown} more in the brief`]] : []);

  return {
    date: view.date,
    title: view.title,
    briefUrl,
    lead: `${totals.lead} ${totals.parts.join(' · ')}`,
    sections: [
      { header: `Review first: ${review.headline}`, lines: [[review.ask], ...reviewRows, ...more(review.rows.length, review.all.length)] },
      { header: `Frost warning: ${warning.headline}`, lines: warning.rows.length > 0 ? [...warningRows, ...more(warning.rows.length, warning.all.length)] : [[warning.ask]] },
      { header: `Blockers: ${blockers.headline}`, lines: blockers.rows.length > 0 ? [...blockerRows, ...more(blockers.rows.length, blockers.all.length)] : [[blockers.ask]] },
      { header: 'The ice', lines: [[boss.line], ...boss.notes.map((note): Line => [note])] },
    ],
  };
}
