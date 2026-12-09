import { chatKind } from '@/chat/kinds';
import { chatOutline } from '@/chat/outline';
import { config } from '@/config';
import { loadLibrary } from '@/recap/load';
import { buildView } from '@/recap/view';

// Posting to the team chat is off unless the config turns it on.
export const chatEnabled = config.chat?.enabled === true;

// The newest day's chat message, ready to send, and where it may be sent.
export function chatMessage(date?: string) {
  const { days } = loadLibrary();
  const at = date ? days.findIndex((d) => d.date === date) : days.length - 1;
  if (at < 0) throw new Error(date ? `No brief for ${date}` : 'No briefs to post');
  const { name, host, format } = chatKind(config.chat?.kind);
  return { date: days[at].date, chat: name, host, message: format(chatOutline(buildView(days[at], days[at - 1]?.date), config.artifact.url)) };
}
