// The avatar picker in the single-file page. A teammate opens it from their own step, tries
// options against a live preview and saves; the choice is kept in the artifact's shared database,
// shown to everyone straight away and read back by the routine for the next brief.
import { Avatar, Style } from '@dicebear/core/lite';
import { fieldsOf, sanitize, type Choices, type Field } from '../../src/avatar-choices';

type Boot = { set: string; definition: unknown; pool: Choices; choices: Record<string, Choices>; people: { id: string; name: string }[] };
type Doc = { id: string; exists: boolean; data(): Record<string, unknown> | undefined };
type Db = {
  doc(path: string): { set(data: Record<string, unknown>): Promise<void> };
  collection(path: string): { onSnapshot(next: (snap: { docs: Doc[] }) => void, error?: (e: unknown) => void): () => void };
};
declare global {
  interface Window {
    claude?: { use(name: 'db'): Promise<Db | null> };
  }
}

const boot: Boot = JSON.parse(document.getElementById('brrrief-avatars')!.textContent!);
const style = new Style(boot.definition as never);
const fields = fieldsOf(boot.definition);
const names = new Map(boot.people.map((person) => [person.id, person.name]));
// Each person's saved choices: the ones the page was built with, then whatever the database says.
const saved = new Map<string, Choices>(Object.entries(boot.choices));

const draw = (personId: string, choices: Choices) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(new Avatar(style, { seed: personId, backgroundColor: [], ...boot.pool, ...choices } as never).toString())}`;

function paint(personId: string) {
  const src = draw(personId, saved.get(personId) ?? {});
  for (const img of document.querySelectorAll<HTMLImageElement>('img[data-person]')) {
    if (img.dataset.person === personId) img.src = src;
  }
}

// Absent outside the Claude viewer, where the picker hands over the settings to copy instead.
const database: Promise<Db | null> = (window.claude?.use('db') ?? Promise.resolve(null)).catch(() => null);

database.then((db) => {
  db?.collection('avatars').onSnapshot(
    (snap) => {
      const now = new Map<string, Choices>();
      for (const doc of snap.docs) {
        const data = doc.data();
        // A choice made for another set says nothing about this one.
        if (names.has(doc.id) && data?.set === boot.set) now.set(doc.id, sanitize(boot.definition, data.options));
      }
      for (const personId of names.keys()) {
        const next = now.get(personId) ?? boot.choices[personId] ?? {};
        if (JSON.stringify(next) === JSON.stringify(saved.get(personId) ?? {})) continue;
        saved.set(personId, next);
        paint(personId);
      }
    },
    () => {},
  );
});

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const dialog = el('dialog', 'picker');
const layout = el('div', 'picker-layout');
const who = el('div', 'picker-who');
const tile = el('div', 'avatar-tile');
const preview = el('img');
preview.alt = '';
preview.width = preview.height = 188;
tile.append(preview);
const title = el('h2');
who.append(tile, title, el('p', undefined, 'Anything left on Auto stays as it was drawn for you.'));
const form = el('div', 'picker-fields');
const actions = el('div', 'picker-actions');
const note = el('p');
note.setAttribute('role', 'status');
const cancel = el('button', 'btn', 'Cancel');
const reset = el('button', 'btn', 'Start over');
const save = el('button', 'btn pink', 'Save avatar');
for (const button of [cancel, reset, save]) button.type = 'button';
actions.append(note, cancel, reset, save);
layout.append(who, form, actions);
dialog.append(layout);
document.body.append(dialog);

let editing = '';
let draft: Choices = {};

// In brackets so they can never collide with a variant or colour the set offers.
const AUTO = '(auto)';
const NONE = '(none)';

function chosen(field: Field): string {
  if (field.kind === 'color') return (draft[`${field.name}Color`] as string[] | undefined)?.[0] ?? AUTO;
  if (draft[`${field.name}Probability`] === 0) return NONE;
  return (draft[`${field.name}Variant`] as string[] | undefined)?.[0] ?? AUTO;
}

function choose(field: Field, value: string) {
  const key = field.kind === 'color' ? `${field.name}Color` : `${field.name}Variant`;
  delete draft[key];
  delete draft[`${field.name}Probability`];
  if (value === NONE) draft[`${field.name}Probability`] = 0;
  else if (value !== AUTO) {
    draft[key] = [value];
    if (field.kind === 'variant' && field.optional) draft[`${field.name}Probability`] = 100;
  }
  refresh();
}

const label = (value: string) => value.replace(/([A-Z])/g, ' $1').toLowerCase();

for (const field of fields) {
  const group = el('fieldset');
  group.append(el('legend', undefined, field.label));
  const chips = el('div', 'picker-chips');
  const options = [AUTO, ...(field.kind === 'variant' && field.optional ? [NONE] : []), ...field.values];
  for (const value of options) {
    const chip = el('button');
    chip.type = 'button';
    chip.dataset.field = field.name + field.kind;
    chip.dataset.value = value;
    if (field.kind === 'color' && value !== AUTO) {
      chip.className = 'swatch';
      chip.style.setProperty('--swatch', `#${value}`);
      chip.setAttribute('aria-label', `#${value}`);
      chip.title = `#${value}`;
    } else {
      chip.textContent = value === AUTO ? 'Auto' : value === NONE ? 'None' : label(value);
    }
    chip.addEventListener('click', () => choose(field, value));
    chips.append(chip);
  }
  group.append(chips);
  form.append(group);
}

function refresh() {
  preview.src = draw(editing, draft);
  for (const field of fields) {
    const current = chosen(field);
    for (const chip of form.querySelectorAll<HTMLButtonElement>(`button[data-field="${field.name + field.kind}"]`)) {
      chip.setAttribute('aria-pressed', String(chip.dataset.value === current));
    }
  }
}

function open(personId: string) {
  editing = personId;
  draft = structuredClone(saved.get(personId) ?? {});
  title.textContent = `${names.get(personId) ?? 'Your'}’s avatar`;
  note.textContent = '';
  actions.querySelector('textarea')?.remove();
  refresh();
  dialog.showModal();
  form.scrollTop = 0;
}

cancel.addEventListener('click', () => dialog.close());
reset.addEventListener('click', () => {
  draft = {};
  refresh();
});

// Outside the Claude viewer nothing can be saved, so the settings are handed over to pass on.
function handOver() {
  const text = JSON.stringify({ [editing]: draft });
  const show = () => {
    const box = actions.querySelector('textarea') ?? actions.appendChild(el('textarea'));
    box.readOnly = true;
    box.value = text;
    box.select();
    note.textContent = 'Copy these settings and send them to whoever runs your brief.';
  };
  if (!navigator.clipboard) return show();
  navigator.clipboard.writeText(text).then(() => {
    note.textContent = 'Settings copied. Send them to whoever runs your brief.';
  }, show);
}

save.addEventListener('click', async () => {
  const db = await database;
  if (!db) return handOver();
  save.disabled = true;
  note.textContent = 'Saving…';
  try {
    await db.doc(`avatars/${editing}`).set({ set: boot.set, options: draft });
    saved.set(editing, structuredClone(draft));
    paint(editing);
    dialog.close();
  } catch {
    note.textContent = 'Not saved. Your access to this brief may be view-only: ask its owner for Contributor access.';
  } finally {
    save.disabled = false;
  }
});

database.then((db) => {
  if (!db) save.textContent = 'Copy settings';
});

// One "Change avatar" control on each teammate's own step.
for (const img of document.querySelectorAll<HTMLImageElement>('.turn-who .avatar-tile img[data-person]')) {
  const personId = img.dataset.person!;
  const button = el('button', 'avatar-edit', 'Change avatar');
  button.type = 'button';
  button.addEventListener('click', () => open(personId));
  img.closest('.avatar-tile')!.after(button);
}
