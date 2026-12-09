import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { recapSchema } from '@/recap/schema';
import { buildView } from '@/recap/view';
import { googleChatCard } from './google-chat';
import { CHAT_KINDS, chatKind } from './kinds';
import { chatOutline } from './outline';
import { slackMessage } from './slack';

const day = recapSchema.parse(JSON.parse(readFileSync(new URL('../recap/fixtures/2026-10-15.json', import.meta.url), 'utf8')));
const outline = chatOutline(buildView(day, '2026-10-14'), 'https://claude.ai/artifact/example');

describe('chat outline', () => {
  it('leads with the totals, then the forecast, then the ice', () => {
    expect(outline.lead).toBe('Since yesterday: 9 PRs opened · 6 merged · 7 new tickets · 5 done');
    expect(outline.sections.map((s) => s.header)).toEqual(['Review first: 8 waiting for review', 'Frost warning: 4 about to freeze', 'Blockers: 3 nobody is on yet', 'The ice']);
    expect(outline.sections[1].lines.at(-1)).toEqual(['+ 1 more in the brief']);
  });

  it('names tickets and nobody, as on the Today screen', () => {
    for (const person of day.people) expect(JSON.stringify(outline)).not.toContain(person.name);
  });
});

describe('Google Chat card', () => {
  const card = googleChatCard(outline);
  const text = JSON.stringify(card);

  it('leads with the day, the forecast and a button to the brief', () => {
    const { header, sections } = card.cardsV2[0].card;
    expect(header.subtitle).toBe('Daily brief · Thursday 15 Oct 2026');
    expect(sections.map((s) => ('header' in s ? s.header : null))).toEqual([null, 'Review first: 8 waiting for review', 'Frost warning: 4 about to freeze', 'Blockers: 3 nobody is on yet', 'The ice', null]);
    expect(text).toContain('"url":"https://claude.ai/artifact/example"');
  });

  it('links tickets in HTML', () => {
    expect(text).toContain('<a href=\\"https://example.atlassian.net/browse/BIKE-431\\">BIKE-431</a>');
  });
});

describe('Slack message', () => {
  const message = slackMessage(outline);

  it('has a header, one block for the totals and each section, and a button to the brief', () => {
    expect(message.blocks.map((b) => b.type)).toEqual(['header', 'section', 'section', 'section', 'section', 'section', 'actions']);
    expect(message.blocks[0]).toEqual({ type: 'header', text: { type: 'plain_text', text: 'Brrrief · Thursday 15 Oct 2026' } });
    expect(message.blocks.at(-1)).toMatchObject({ elements: [{ url: 'https://claude.ai/artifact/example' }] });
    expect(message.text).toContain('https://claude.ai/artifact/example');
  });

  it('writes links and bold the way Slack reads them, and escapes the rest', () => {
    const text = JSON.stringify(message);
    expect(text).toContain('*Review first: 8 waiting for review*');
    expect(text).toContain('<https://example.atlassian.net/browse/BIKE-431|BIKE-431> · no reviewer · 4 working days');
    expect(text).not.toContain('<a href');
    const odd = slackMessage({ ...outline, lead: 'a < b & c', sections: [] });
    expect(odd.blocks[1]).toMatchObject({ text: { text: 'a &lt; b &amp; c' } });
  });
});

describe('chat kinds', () => {
  it('defaults to Google Chat and rejects a kind it does not know', () => {
    expect(chatKind().name).toBe('Google Chat');
    expect(chatKind('slack').host).toBe('https://hooks.slack.com/');
    expect(() => chatKind('pigeon')).toThrow('Unknown chat kind "pigeon". Available: google-chat, slack');
    for (const kind of Object.values(CHAT_KINDS)) expect(kind.host).toMatch(/^https:\/\/.+\/$/);
  });
});
