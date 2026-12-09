// Checks the team's config and says what is wrong with it: npm run check-config
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const at = (file) => fileURLToPath(new URL(file, import.meta.url));
const vite = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, ws: false }, resolve: { alias: { '@': at('../src') } } });
let file;
let result;
try {
  const { config, configFile } = await vite.ssrLoadModule(at('../src/config.ts'));
  const { checkConfig } = await vite.ssrLoadModule(at('../src/config-check.ts'));
  file = configFile;
  result = checkConfig(config);
} finally {
  await vite.close();
}

for (const error of result.errors) console.log(`Error: ${error}`);
for (const warning of result.warnings) console.log(`Warning: ${warning}`);
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
console.log(result.errors.length + result.warnings.length === 0 ? `${file} looks good.` : `${file}: ${count(result.errors.length, 'error')}, ${count(result.warnings.length, 'warning')}.`);
process.exit(result.errors.length > 0 ? 1 : 0);
