import { googleChatCard } from './google-chat';
import type { Outline } from './outline';
import { slackMessage } from './slack';

// The chats a brief can be posted to, by the name used in the config ("chat.kind"). Each takes the
// same outline and posts to a webhook address that must start with `host`. Adding a chat is one
// formatter and one line here.
export const CHAT_KINDS: Record<string, { name: string; host: string; format: (outline: Outline) => unknown }> = {
  'google-chat': { name: 'Google Chat', host: 'https://chat.googleapis.com/', format: googleChatCard },
  slack: { name: 'Slack', host: 'https://hooks.slack.com/', format: slackMessage },
};
export const DEFAULT_CHAT_KIND = 'google-chat';

export function chatKind(kind: string = DEFAULT_CHAT_KIND) {
  const found = CHAT_KINDS[kind];
  if (!found) throw new Error(`Unknown chat kind "${kind}". Available: ${Object.keys(CHAT_KINDS).join(', ')}`);
  return found;
}
