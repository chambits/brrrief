import { z } from 'zod';
import { AVATAR_SETS } from './avatar';
import { CHAT_KINDS } from './chat/kinds';

// Checks a team's brrrief.config.json. Errors are mistakes the collector cannot work around;
// warnings are things that work but may not be what the team meant.

const names = z.array(z.string().min(1));
const ITEM_STATES = ['done', 'merged', 'opened', 'in_progress', 'in_review', 'reopened'] as const;

const configSchema = z.object({
  workspaceId: z.string().min(1),
  timeZone: z.string().min(1),
  jira: z.object({ site: z.string().min(1), project: z.string().min(1), ignoreIssueTypes: names }),
  github: z.object({ repos: names }),
  statuses: z.object({
    backlog: names,
    todo: names,
    onHold: names,
    active: names,
    done: names,
    closedWithoutWork: names,
    waitingForReview: names,
    itemState: z.record(z.string(), z.object({ state: z.enum(ITEM_STATES), statusLabel: z.string().min(1).optional() })),
  }),
  ice: z.object({ stuckAfterDays: z.number().int().positive() }),
  backlogWaitingDays: z.number().int().positive(),
  rowsPerPerson: z.number().int().positive(),
  artifact: z.object({ url: z.url() }),
  chat: z.object({ enabled: z.boolean().optional(), kind: z.string().optional() }).optional(),
  avatars: z.object({ set: z.string().min(1) }),
  people: z.array(z.object({ personId: z.string().min(1), name: z.string().min(1), role: z.string().optional(), jiraName: z.string().min(1), github: z.string().optional() })).min(1),
});

const validTimeZone = (zone: string) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};
const repeated = (values: string[]) => [...new Set(values.filter((value, k) => values.indexOf(value) !== k))];

export function checkConfig(input: unknown): { errors: string[]; warnings: string[] } {
  const parsed = configSchema.safeParse(input);
  if (!parsed.success) return { errors: parsed.error.issues.map((issue) => `${issue.path.join('.') || 'config'}: ${issue.message}`), warnings: [] };
  const config = parsed.data;
  const errors: string[] = [];
  const warnings: string[] = [];
  const { statuses } = config;

  if (!validTimeZone(config.timeZone)) errors.push(`timeZone "${config.timeZone}" is not a time zone name such as Europe/Lisbon`);
  for (const repo of config.github.repos) if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) errors.push(`github.repos: "${repo}" should be written as owner/name`);

  // Every status belongs to one group, so a ticket is never both active and done.
  const groups = { backlog: statuses.backlog, onHold: statuses.onHold, active: statuses.active, done: statuses.done, closedWithoutWork: statuses.closedWithoutWork };
  const groupOf = new Map<string, string>();
  for (const [group, list] of Object.entries(groups)) {
    for (const status of list) {
      const other = groupOf.get(status);
      if (other) errors.push(`statuses: "${status}" is in both ${other} and ${group}`);
      else groupOf.set(status, group);
    }
  }
  if (statuses.active.length === 0) errors.push('statuses.active is empty, so no ticket can ever freeze');
  if (statuses.done.length === 0) errors.push('statuses.done is empty, so nothing ever counts as finished');
  for (const status of statuses.waitingForReview) if (!statuses.active.includes(status)) errors.push(`statuses.waitingForReview: "${status}" is not in statuses.active`);
  for (const status of statuses.todo) if (!statuses.backlog.includes(status)) errors.push(`statuses.todo: "${status}" is not in statuses.backlog`);

  for (const id of repeated(config.people.map((p) => p.personId))) errors.push(`people: personId "${id}" is used twice`);
  for (const name of repeated(config.people.map((p) => p.jiraName))) errors.push(`people: jiraName "${name}" is used twice`);
  for (const login of repeated(config.people.flatMap((p) => (p.github ? [p.github.toLowerCase()] : [])))) errors.push(`people: github "${login}" is used twice`);

  if (!AVATAR_SETS.includes(config.avatars.set)) errors.push(`avatars.set "${config.avatars.set}" is not one of: ${AVATAR_SETS.join(', ')}`);
  if (config.chat?.kind && !(config.chat.kind in CHAT_KINDS)) errors.push(`chat.kind "${config.chat.kind}" is not one of: ${Object.keys(CHAT_KINDS).join(', ')}`);

  for (const status of Object.keys(statuses.itemState)) {
    if (!groupOf.has(status)) warnings.push(`statuses.itemState: "${status}" is in no group, so tickets there never freeze and never count as done`);
  }
  if (statuses.waitingForReview.length === 0) warnings.push('statuses.waitingForReview is empty, so the review column stays empty');
  if (statuses.todo.length === 0) warnings.push('statuses.todo is empty, so no ticket is counted as picked but not started');
  for (const person of config.people) if (!person.github) warnings.push(`people: ${person.name} has no github login, so their pull requests are not matched to them`);
  if (config.github.repos.length === 0) warnings.push('github.repos is empty, so the brief is built from Jira alone');
  if (config.artifact.url.endsWith('/your-artifact-id')) warnings.push('artifact.url is still the placeholder from the example config');

  return { errors, warnings };
}
