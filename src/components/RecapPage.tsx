import type { Library } from '@/recap/load';
import { buildView } from '@/recap/view';
import { Logo } from './Logo';
import { CubeIcon } from './art';
import { Avatar, IcePanel, NewPanel, PersonPanel, TodayPanel } from './panels';
import { Stepper, type Step } from './Stepper';

// One day's recap: Today, a step per teammate, The ice, then New & parked.
export function RecapPage({ library, date, eyebrow = 'Daily brief' }: { library: Library; date: string; eyebrow?: string }) {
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
      <Logo variant="lockup" size={28} />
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
