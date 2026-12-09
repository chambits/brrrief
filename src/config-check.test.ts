import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { config } from './config';
import { checkConfig } from './config-check';

const example = () => JSON.parse(readFileSync(new URL('../brrrief.config.example.json', import.meta.url), 'utf8'));

describe('config check', () => {
  it('finds no errors in the example config or in the team’s own', () => {
    expect(checkConfig(example()).errors).toEqual([]);
    expect(checkConfig(config).errors).toEqual([]);
  });

  it('rejects a status that is in two groups, and a review status that cannot freeze', () => {
    const bad = example();
    bad.statuses.done.push('In Progress');
    bad.statuses.waitingForReview.push('QA');
    expect(checkConfig(bad).errors).toEqual(['statuses: "In Progress" is in both active and done', 'statuses.waitingForReview: "QA" is not in statuses.active']);
  });

  it('rejects a board on which nothing can freeze', () => {
    const bad = example();
    bad.statuses.active = [];
    bad.statuses.waitingForReview = [];
    expect(checkConfig(bad).errors).toContain('statuses.active is empty, so no ticket can ever freeze');
  });

  it('rejects people who would be mixed up, and settings it does not know', () => {
    const bad = example();
    bad.people[1].personId = bad.people[0].personId;
    bad.timeZone = 'Lisbon time';
    bad.chat = { enabled: true, kind: 'pigeon' };
    bad.github.repos = ['bike-rental'];
    expect(checkConfig(bad).errors).toEqual([
      'timeZone "Lisbon time" is not a time zone name such as Europe/Lisbon',
      'github.repos: "bike-rental" should be written as owner/name',
      'people: personId "p-nadia" is used twice',
      'chat.kind "pigeon" is not one of: google-chat, slack',
    ]);
  });

  it('says which setting is missing or the wrong type', () => {
    const bad = example();
    delete bad.statuses.todo;
    bad.ice.stuckAfterDays = 'seven';
    expect(checkConfig(bad).errors.map((e) => e.split(':')[0])).toEqual(['statuses.todo', 'ice.stuckAfterDays']);
  });

  it('warns, without failing, about things that work but may not be meant', () => {
    const odd = example();
    odd.statuses.itemState.Shipped = { state: 'merged' };
    delete odd.people[0].github;
    const { errors, warnings } = checkConfig(odd);
    expect(errors).toEqual([]);
    expect(warnings).toContain('statuses.itemState: "Shipped" is in no group, so tickets there never freeze and never count as done');
    expect(warnings).toContain('people: Nadia has no github login, so their pull requests are not matched to them');
  });
});
