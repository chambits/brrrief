'use client';

import { createContext, use, useEffect, useState, type ReactNode } from 'react';

// The only client-side code on the page: which step is showing. Every panel is rendered on the
// server and passed in; this component just shows one at a time.

export type Step = { id: string; label: string; icon: ReactNode; panel: ReactNode };

const GoToStep = createContext<(id: string) => void>(() => {});

type Place = { index: number; visited: ReadonlySet<number> };

// Moving on marks the step being left as visited.
const moveTo = (place: Place, index: number): Place => (index === place.index ? place : { index, visited: new Set(place.visited).add(place.index) });

export function Stepper({ heading, steps }: { heading: ReactNode; steps: Step[] }) {
  const [{ index, visited }, setPlace] = useState<Place>({ index: 0, visited: new Set() });
  const count = steps.length;
  const next = () => setPlace((place) => moveTo(place, (place.index + 1) % count));
  const back = () => setPlace((place) => moveTo(place, (place.index + count - 1) % count));

  // Presenter keys: left and right arrows move between steps.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const step = event.key === 'ArrowRight' ? 1 : count - 1;
      setPlace((place) => moveTo(place, (place.index + step) % count));
      event.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [count]);

  const goTo = (id: string) => {
    const target = steps.findIndex((step) => step.id === id);
    if (target >= 0) setPlace((place) => moveTo(place, target));
  };

  return (
    <GoToStep value={goTo}>
      <header className="top">
        {heading}
        <div className="top-nav">
          <button type="button" className="btn" onClick={back}>
            Back
          </button>
          <button type="button" className="btn pink" onClick={next}>
            {index === count - 1 ? 'Back to start' : 'Next →'}
          </button>
        </div>
      </header>
      <nav className="rail" aria-label="Steps">
        {steps.map((step, k) => {
          const seen = k !== index && visited.has(k);
          return (
            <button key={step.id} type="button" className={seen ? 'seen' : undefined} aria-current={k === index ? 'step' : undefined} onClick={() => setPlace((place) => moveTo(place, k))}>
              {step.icon}
              {step.label}
              {seen ? (
                <svg className="tick" viewBox="0 0 16 16" role="img" aria-label="visited">
                  <circle cx="8" cy="8" r="7" />
                  <path d="M4.5 8.2l2.4 2.4 4.6-5" />
                </svg>
              ) : null}
            </button>
          );
        })}
      </nav>
      {steps.map((step, k) => (
        <section key={step.id} data-step={step.id} aria-label={step.label} hidden={k !== index}>
          {step.panel}
        </section>
      ))}
    </GoToStep>
  );
}

// A button inside a server-rendered panel that jumps to another step. `data-goto` and the sections'
// `data-step` are for the single-file page (scripts/stepper.js), which has no React to do this.
export function StepButton({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const goTo = use(GoToStep);
  return (
    <button type="button" className={className} data-goto={to} onClick={() => goTo(to)}>
      {children}
    </button>
  );
}
