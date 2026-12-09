import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Choices } from './avatar-choices';

// A team's own files are optional: a fresh clone has only the example config and no data/ folder,
// and must still build, test and show the demo.
const read = <T>(at: string): T | undefined => (existsSync(at) ? (JSON.parse(readFileSync(at, 'utf8')) as T) : undefined);
// Each path is spelled out so the bundler can see exactly which files are read.
const root = process.cwd();

// Only the settings the code reads. The collector reads the rest; see collector/COLLECT.md.
type Config = { artifact: { url: string }; chat?: { enabled?: boolean; kind?: string }; avatars: { set: string } };

const own = read<Config>(path.join(root, 'brrrief.config.json'));
const loaded = own ?? read<Config>(path.join(root, 'brrrief.config.example.json'));
if (!loaded) throw new Error('No brrrief.config.json or brrrief.config.example.json found');
export const config: Config = loaded;
// Which file the settings came from, for messages.
export const configFile = own ? 'brrrief.config.json' : 'brrrief.config.example.json';

// The team's avatar defaults under "*" and each person's own choices under their personId.
export const storedAvatars: Record<string, Choices> = read(path.join(root, 'data', 'avatars.json')) ?? {};
