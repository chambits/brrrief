import type { Line, Outline } from './outline';

// A Slack message for an incoming webhook, in Block Kit. Slack's own text format writes links as
// <url|text> and bold as *text*.

const esc = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const write = (line: Line) => line.map((part) => (typeof part === 'string' ? esc(part) : part.url ? `<${part.url}|${esc(part.key)}>` : esc(part.key))).join('');
const text = (body: string) => ({ type: 'section', text: { type: 'mrkdwn', text: body } });

export function slackMessage(outline: Outline) {
  return {
    // Shown in notifications, where blocks are not drawn.
    text: `Daily brief for ${outline.title}: ${outline.briefUrl}`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: `Brrrief · ${outline.title}` } },
      text(esc(outline.lead)),
      ...outline.sections.map((section) => text(`*${esc(section.header)}*\n${section.lines.map(write).join('\n')}`)),
      { type: 'actions', elements: [{ type: 'button', text: { type: 'plain_text', text: 'Open the brief' }, url: outline.briefUrl }] },
    ],
  };
}
