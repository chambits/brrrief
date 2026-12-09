// What a person may choose for their own avatar, read from the avatar set's definition so the same
// code serves every set. Shared by the server render and the picker in the single-file page.

export type Choices = Record<string, unknown>;

type Definition = {
  components?: Record<string, { probability?: number; variants?: Record<string, unknown> }>;
  colors?: Record<string, { values?: string[] }>;
};

export type Field =
  // `optional` parts can be left off altogether ("None").
  | { kind: 'variant'; name: string; label: string; values: string[]; optional: boolean }
  | { kind: 'color'; name: string; label: string; values: string[] };

// Part names the sets use that say little on their own.
const LABELS: Record<string, string> = { top: 'Hair or hat' };
const words = (name: string) => name.replace(/([A-Z])/g, ' $1').toLowerCase();
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const hex = (value: string) => value.replace(/^#/, '').toLowerCase();

export function fieldsOf(definition: unknown): Field[] {
  const { components = {}, colors = {} } = definition as Definition;
  const fields: Field[] = [];
  for (const [name, part] of Object.entries(components)) {
    const values = Object.keys(part.variants ?? {});
    if (values.length > 0) fields.push({ kind: 'variant', name, label: LABELS[name] ?? sentence(words(name)), values, optional: part.probability !== undefined });
  }
  for (const [name, color] of Object.entries(colors)) {
    // The page draws avatars on its own tile, so the set's background is never used.
    if (name === 'background' || !color.values?.length) continue;
    fields.push({ kind: 'color', name, label: `${sentence(words(name))} colour`, values: color.values.map(hex) });
  }
  return fields;
}

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

// Keeps only choices the set really offers. Saved choices come from other people, so nothing else
// is ever passed on to the drawing code.
export function sanitize(definition: unknown, input: unknown): Choices {
  const choices: Choices = {};
  if (typeof input !== 'object' || input === null) return choices;
  const given = input as Choices;
  for (const field of fieldsOf(definition)) {
    if (field.kind === 'color') {
      const value = first(given[`${field.name}Color`]);
      if (typeof value === 'string' && field.values.includes(hex(value))) choices[`${field.name}Color`] = [hex(value)];
      continue;
    }
    if (field.optional && given[`${field.name}Probability`] === 0) {
      choices[`${field.name}Probability`] = 0;
      continue;
    }
    const value = first(given[`${field.name}Variant`]);
    if (typeof value === 'string' && field.values.includes(value)) {
      choices[`${field.name}Variant`] = [value];
      if (field.optional) choices[`${field.name}Probability`] = 100;
    }
  }
  return choices;
}
