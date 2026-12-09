import type { Line, Outline } from './outline';

// A Google Chat card. Its text takes a small set of HTML tags: <b>, <a href> and <br>.

const esc = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const write = (line: Line) => line.map((part) => (typeof part === 'string' ? esc(part) : part.url ? `<a href="${esc(part.url)}">${esc(part.key)}</a>` : esc(part.key))).join('');

export function googleChatCard(outline: Outline) {
  return {
    text: `Daily brief for ${outline.title}: ${outline.briefUrl}`,
    cardsV2: [
      {
        cardId: `brrrief-${outline.date}`,
        card: {
          header: { title: 'Brrrief', subtitle: `Daily brief · ${outline.title}` },
          sections: [
            { widgets: [{ textParagraph: { text: esc(outline.lead) } }] },
            ...outline.sections.map((section) => ({ header: section.header, widgets: [{ textParagraph: { text: section.lines.map(write).join('<br>') } }] })),
            { widgets: [{ buttonList: { buttons: [{ text: 'Open the brief', onClick: { openLink: { url: outline.briefUrl } } }] } }] },
          ],
        },
      },
    ],
  };
}
