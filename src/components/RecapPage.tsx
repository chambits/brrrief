import Link from 'next/link';
import type { Library } from '@/recap/load';
import { buildView } from '@/recap/view';
import { Logo } from './Logo';
import { CubeIcon } from './art';
import { Avatar, IcePanel, NewPanel, PersonPanel, TodayPanel } from './panels';
import { Stepper, type Step } from './Stepper';

// One day's recap: Today, a step per teammate, The ice, then New & parked. `homeHref` links the logo
// home on the website; the single-file brief has no home to go to, so it leaves it out.
export function RecapPage({ library, date, eyebrow = 'Daily brief', homeHref }: { library: Library; date: string; eyebrow?: string; homeHref?: string }) {
  const at = library.days.findIndex((day) => day.date === date);
  const view = buildView(library.days[at], library.days[at - 1]?.date);

  const steps: Step[] = [
    { id: 'today', label: 'Today', icon: <CubeIcon tone="yellow" />, panel: <TodayPanel today={view.today} /> },
    ...view.people.map((person) => ({
      id: `person-${person.id}`,
      label: person.name,
      icon: <Avatar personId={person.id} size={38} />,
      panel: <PersonPanel person={person} />,
    })),
    { id: 'ice', label: 'The ice', icon: <CubeIcon tone="ice" />, panel: <IcePanel ice={view.ice} /> },
    { id: 'new', label: 'New & parked', icon: <CubeIcon tone="purple" />, panel: <NewPanel fresh={view.fresh} /> },
  ];

  const heading = (
    <div className="top-title">
      {homeHref ? (
        // _top: the landing page shows this page in a frame, and home should replace the whole page.
        <Link className="logo-link" href={homeHref} target="_top" aria-label="Brrrief home">
          <Logo variant="lockup" size={28} />
        </Link>
      ) : (
        <Logo variant="lockup" size={28} />
      )}
      <div className="top-date">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{view.title}</h1>
      </div>
    </div>
  );

  return (
    <main className="page">
      <Stepper heading={heading} steps={steps} />
    </main>
  );
}
