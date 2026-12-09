// Writes one day's brief as a single HTML file: node scripts/render.mjs <out.html> [YYYY-MM-DD]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';

const [out, date] = process.argv.slice(2);
if (!out) {
  console.error('Usage: node scripts/render.mjs <out.html> [YYYY-MM-DD]');
  process.exit(1);
}

const at = (file) => fileURLToPath(new URL(file, import.meta.url));
const alias = { '@': at('../src'), 'next/image': at('./image-stub.tsx') };

// The avatar picker is the one piece of the page that runs in the browser, so it is bundled.
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  resolve: { alias },
  build: { write: false, lib: { entry: at('./client/picker.ts'), formats: ['iife'], name: 'BrrriefPicker' } },
});
// The drawing library carries a literal U+FFFD, which reads as a damaged file once inlined.
const picker = [bundle].flat()[0].output[0].code.replaceAll('\uFFFD', '\\uFFFD');

// Vite is only here to load the TypeScript components; nothing is served.
const vite = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, ws: false },
  resolve: { alias },
});
try {
  const { renderBrief } = await vite.ssrLoadModule(at('./page.tsx'));
  const brief = renderBrief(picker, date);
  writeFileSync(out, brief.html);
  console.log(`Brief for ${brief.date} written to ${out}`);
} finally {
  await vite.close();
}
