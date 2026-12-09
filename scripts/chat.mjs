// Posts the newest brief to the team's chat: node scripts/chat.mjs [--dry] [YYYY-MM-DD]
// Nothing is sent unless `chat.enabled` is true in the config. The webhook address comes from
// BRRRIEF_CHAT_WEBHOOK and is never printed: anyone who has it can post to the space. Without it,
// or with --dry, the message is printed instead of sent.
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const date = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const webhook = process.env.BRRRIEF_CHAT_WEBHOOK;

const at = (file) => fileURLToPath(new URL(file, import.meta.url));
const vite = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, ws: false }, resolve: { alias: { '@': at('../src') } } });
let built;
let enabled;
try {
  const chat = await vite.ssrLoadModule(at('./chat.ts'));
  enabled = chat.chatEnabled;
  built = chat.chatMessage(date);
} finally {
  await vite.close();
}

if (!enabled && !dry) {
  console.log('Chat is turned off in the config (chat.enabled), so nothing was sent.');
  process.exit(0);
}

if (dry || !webhook) {
  if (!webhook && !dry) console.log('BRRRIEF_CHAT_WEBHOOK is not set, so nothing was sent. This is the message:');
  console.log(JSON.stringify(built.message, null, 2));
  process.exit(0);
}

if (!webhook.startsWith(built.host)) {
  console.error(`BRRRIEF_CHAT_WEBHOOK is not a ${built.chat} webhook address, so nothing was sent.`);
  process.exit(1);
}
const response = await fetch(webhook, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(built.message) });
if (!response.ok) {
  console.error(`${built.chat} refused the message: HTTP ${response.status}.`);
  process.exit(1);
}
console.log(`Brief for ${built.date} posted to the team chat.`);
