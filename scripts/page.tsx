import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { avatarBoot, avatarPath, avatarSvg } from '@/avatar';
import { RecapPage } from '@/components/RecapPage';
import { loadLibrary } from '@/recap/load';

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');

// What the publish skeleton and the missing Next.js layout would otherwise provide.
const FRAME_CSS = `
:root { --font-rubik: 'Rubik'; --font-nunito: 'Nunito'; }
html, body { height: 100%; }
.page { min-height: 100%; padding: 0; padding-block: 16px 22px; padding-left: max(32px, env(safe-area-inset-left, 0px)); padding-right: max(32px, env(safe-area-inset-right, 0px)); }
@media (max-width: 700px) { .page { padding-block: 14px 20px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); } }
`;

// One day's brief as a single self-contained page: styles, avatars and the stepper are all inline.
// `picker` is the built scripts/client/picker.ts.
export function renderBrief(picker: string, date?: string): { html: string; date: string } {
  const library = loadLibrary();
  const day = date ? library.days.find((d) => d.date === date) : library.days.at(-1);
  if (!day) throw new Error(date ? `No brief for ${date}` : 'No briefs to render');

  let body = renderToStaticMarkup(<RecapPage library={library} date={day.date} />);
  for (const { personId } of day.people) {
    const uri = `data:image/svg+xml;base64,${Buffer.from(avatarSvg(personId, { teamLook: !library.sample })).toString('base64')}`;
    body = body.replaceAll(`src="${avatarPath(personId)}"`, `data-person="${personId}" src="${uri}"`);
  }

  // React hoists a preload hint for each eager image; the avatars are inline, so those go.
  body = body.replace(/<link rel="preload"[^>]*>/g, '');

  const boot = {
    ...avatarBoot(day.people.map((person) => person.personId), { teamLook: !library.sample }),
    people: day.people.map((person) => ({ id: person.personId, name: person.name })),
  };

  const html = [
    '<title>Brrrief</title>',
    '<meta name="claude:viewport-fit-sides" content="cover">',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400..900&family=Rubik:wght@600;800;900&display=swap">',
    `<style>${read('src/app/globals.css')}${FRAME_CSS}${read('scripts/client/picker.css')}</style>`,
    body,
    `<script>${read('scripts/stepper.js')}</script>`,
    // JSON inside a script tag: a literal "<" could end the tag early.
    `<script type="application/json" id="brrrief-avatars">${JSON.stringify(boot).replaceAll('<', '\\u003c')}</script>`,
    `<script>${picker}</script>`,
  ].join('\n');
  return { html, date: day.date };
}
