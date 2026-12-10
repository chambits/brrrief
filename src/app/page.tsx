import type { Metadata } from 'next';
import Link from 'next/link';
import { CubeIcon } from '@/components/art';
import { IceTicket } from '@/components/ice';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/panels';
import { chatOutline } from '@/chat/outline';
import { ICE_TIERS, ICE_TIER_ORDER } from '@/ice/tiers';
import { loadDemo } from '@/recap/load';
import { buildView } from '@/recap/view';

export const metadata: Metadata = {
  title: { absolute: 'Brrrief: yesterday’s work, ready for standup' },
  description: 'What each person moved, what needs a hand, and the tickets that have gone cold, on one page your team steps through in standup.',
  alternates: { canonical: '/' },
  // The only page search engines may list; the layout keeps the rest out.
  robots: { index: true, follow: true },
};

const RUN_STEPS = [
  { step: 'Fork it, privately', text: 'Your fork will hold your team’s ticket summaries, so keep it private.' },
  { step: 'Describe your team', text: 'One config file: the people, the Jira project, the repositories and your board’s statuses.' },
  { step: 'Create the routine', text: 'A scheduled Claude Code routine writes the day’s brief every working morning.' },
];

// The longer a ticket sits, the bigger its drawing in the hero.
const HERO_SIZES = [84, 104, 124, 148];

const RULES = [
  { rule: 'No names on the ice.', why: 'The ice screen shows tickets, never the people holding them.' },
  { rule: 'A stuck ticket speaks on its owner’s step.', why: 'It appears there as “Could use a hand”, so the owner raises it, not the page.' },
  { rule: 'A day without moves is not a verdict.', why: 'When nothing changed status, the step says so plainly and moves on.' },
  { rule: 'Parked is not frozen.', why: 'On-hold tickets and the backlog are listed, and never counted against the team.' },
  { rule: 'Every number is backed by tickets.', why: 'A total the page cannot list ticket by ticket is left out.' },
  { rule: 'One screen per step.', why: 'Each step fits a shared 1280 × 720 screen, so nobody scrolls in standup.' },
];

export default function LandingPage() {
  const demoDay = loadDemo().days.at(-1);
  const people = demoDay?.people.slice(0, 3) ?? [];
  // The demo teammate with the longest list stands in for a busy day.
  const demoView = demoDay ? buildView(demoDay) : undefined;
  const busiest = demoView?.people.toSorted((a, b) => b.rows.length - a.rows.length)[0];
  // The same message the routine posts, built from the demo day. The ice section is left out to keep it short.
  const chat = demoView ? chatOutline(demoView, '/demo') : undefined;

  const steps = [
    { icon: <CubeIcon tone="yellow" />, name: 'Today', text: 'Up to three blockers nobody is on, anything that came back, and how much is in the ice.' },
    {
      icon: people.map((person) => <Avatar key={person.personId} personId={person.personId} size={34} />),
      name: 'Each teammate',
      text: 'What they moved since the last brief, who they helped, and anything of theirs that could use a hand.',
    },
    { icon: <CubeIcon tone="ice" />, name: 'The ice', text: 'Every stuck ticket and blocker, oldest and most blocking first, with how long it has sat.' },
    { icon: <CubeIcon tone="purple" />, name: 'New & parked', text: 'Tickets created since the last brief, and what is on hold or waiting to start.' },
  ];

  return (
    <main className="landing">
      <header className="landing-top">
        <Link className="logo-link" href="/" aria-label="Brrrief home">
          <Logo variant="lockup" size={30} />
        </Link>
        <nav className="landing-top-actions" aria-label="Brrrief">
          <Link className="btn landing-btn landing-top-demo" href="/demo">
            Open the demo
          </Link>
          <a className="btn pink landing-btn" href="https://github.com/chambits/brrrief">
            Get it on GitHub
          </a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-words">
          <p className="eyebrow">Free and open source · MIT licence</p>
          <h1>Yesterday’s work, ready for standup.</h1>
          <p>What each person moved, what needs a hand, and the tickets that have gone cold. Brrrief turns yesterday’s Jira and GitHub activity into one page your team steps through together.</p>
          <div className="hero-actions">
            <Link className="btn pink landing-btn" href="/demo">
              Open the demo brief
            </Link>
            <a className="btn landing-btn" href="https://github.com/chambits/brrrief">
              Get it on GitHub
            </a>
          </div>
        </div>
        <figure className="thaw">
          <div className="thaw-row">
            {ICE_TIER_ORDER.map((tier, k) => (
              <div key={tier}>
                <IceTicket tier={tier} size={HERO_SIZES[k]} label={`${ICE_TIERS[tier].label}: ${ICE_TIERS[tier].days}`} />
                <strong>{ICE_TIERS[tier].label}</strong>
                <span>{ICE_TIERS[tier].days}</span>
              </div>
            ))}
          </div>
          <figcaption>A ticket nobody has touched for a week frosts over. The longer it sits, the thicker the ice.</figcaption>
        </figure>
      </section>

      <section className="landing-section">
        <h2>You shipped more yesterday than you can remember</h2>
        <p>
          With an AI assistant writing alongside you, a handful of pull requests can be opened and merged before lunch. By the next morning’s standup, half of it is hard to recall. Brrrief keeps the
          list, so each person’s turn starts with what actually moved and the time goes to what needs a hand.
        </p>
        {busiest ? (
          <figure className="recall">
            <figcaption>
              <span className="landing-icon">
                <Avatar personId={busiest.id} size={44} />
              </span>
              <strong>{busiest.name}’s step in the demo brief</strong>
            </figcaption>
            {busiest.rows.map((row, k) => (
              <div key={k} className="line">
                <span className={`tag status tone-${row.tone}`}>{row.status}</span>
                <span className="key">
                  {row.tickets[0]?.key}
                  {row.tickets.length > 1 ? ` + ${row.tickets.length - 1} more` : ''}
                </span>
                <span>{row.text}</span>
              </div>
            ))}
          </figure>
        ) : null}
      </section>

      <section className="landing-section demo-section">
        <h2>Try it with an invented team</h2>
        <p>This is the real page with made-up people and tickets. Click a step, or click inside and use the arrow keys.</p>
        <div className="demo-frame">
          <iframe src="/demo" title="Demo brief" width={1280} height={720} loading="lazy" />
        </div>
        <Link className="btn landing-btn demo-open" href="/demo">
          Open the demo full screen
        </Link>
      </section>

      <section className="landing-section">
        <h2>Four kinds of step, in standup order</h2>
        <ol className="landing-steps">
          {steps.map((step) => (
            <li key={step.name}>
              <span className="landing-icon">{step.icon}</span>
              <strong>{step.name}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section" id="chat">
        <h2>A nudge in your team chat</h2>
        <p>Optional: each morning the routine can also post the day’s forecast to Google Chat or Slack, with a button to the brief. Like the Today step, it names tickets, never people.</p>
        {chat ? (
          <figure className="chat-card">
            <figcaption>
              <Logo variant="mark" size={34} />
              <span>
                <strong>Brrrief</strong>
                <span>Daily brief · {chat.title}</span>
              </span>
            </figcaption>
            <p>{chat.lead}</p>
            {chat.sections.slice(0, 3).map((section) => (
              <section key={section.header}>
                <h3>{section.header}</h3>
                {section.lines.map((line, k) => (
                  <p key={k}>
                    {line.map((part, j) =>
                      typeof part === 'string' ? (
                        part
                      ) : (
                        <span key={j} className="key">
                          {part.key}
                        </span>
                      ),
                    )}
                  </p>
                ))}
              </section>
            ))}
            <Link className="btn landing-btn" href={chat.briefUrl}>
              Open the brief
            </Link>
          </figure>
        ) : null}
      </section>

      <section className="landing-section">
        <h2>Rules the page keeps</h2>
        <p>A brief read aloud in front of the team has to be fair to the people in it.</p>
        <dl className="landing-rules">
          {RULES.map(({ rule, why }) => (
            <div key={rule}>
              <dt>{rule}</dt>
              <dd>{why}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="landing-section" id="run-it">
        <h2>Run it for your team</h2>
        <p>Allow about an hour. There is no server or database to look after: a Claude Code routine collects yesterday’s work each morning and publishes the brief.</p>
        <ol className="landing-run">
          {RUN_STEPS.map(({ step, text }, k) => (
            <li key={step}>
              <span className="landing-run-num">{k + 1}</span>
              <strong>{step}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <dl className="landing-rules is-three">
          <div>
            <dt>What you need</dt>
            <dd>A Jira Cloud project, your GitHub repositories, and a Claude plan that includes Claude Code routines.</dd>
          </div>
          <div>
            <dt>Your tickets stay yours</dt>
            <dd>The data lives in your private fork and your private brief. No Brrrief service ever sees it.</dd>
          </div>
          <div>
            <dt>
              Optional: a <a href="#chat">morning message</a>
            </dt>
            <dd>Post the day’s forecast to Google Chat or Slack. It takes a webhook and two lines of config.</dd>
          </div>
        </dl>
        <div className="hero-actions">
          <a className="btn pink landing-btn" href="https://github.com/chambits/brrrief/blob/main/docs/setup.md">
            Read the setup guide
          </a>
          <a className="btn landing-btn" href="https://github.com/chambits/brrrief">
            Get it on GitHub
          </a>
        </div>
      </section>

      <footer className="landing-foot">
        <Logo variant="mark" size={22} />
        <span>Brrrief</span>
        <a href="https://github.com/chambits/brrrief/blob/main/docs/setup.md">Setup guide</a>
        <a href="https://github.com/chambits/brrrief">GitHub</a>
        <a href="https://github.com/chambits/brrrief/issues/new/choose">Report a bug</a>
        <a href="https://github.com/chambits/brrrief/blob/main/LICENSE">MIT licence</a>
        <span>
          Avatars drawn with <a href="https://www.dicebear.com">DiceBear</a> voxel-art (CC0).
        </span>
      </footer>
    </main>
  );
}
