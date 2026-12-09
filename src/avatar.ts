import { Avatar, Style } from '@dicebear/core';
import voxelArt from '@dicebear/styles/voxel-art.json';
import { sanitize } from './avatar-choices';
import { config, storedAvatars as stored } from './config';

type StyleDefinition = ConstructorParameters<typeof Style>[0];

// The avatar sets a team can pick from, by the name used in brrrief.config.json ("avatars.set").
// Each is a DiceBear style (MIT library); voxel-art is CC0. Adding a set is one line here.
const SETS: Record<string, StyleDefinition> = {
  'voxel-art': voxelArt as StyleDefinition,
};
export const AVATAR_SETS = Object.keys(SETS);
const DEFAULT_SET = 'voxel-art';

const styles = new Map<string, Style>();
function styleOf(set: string): Style {
  const definition = SETS[set];
  if (!definition) throw new Error(`Unknown avatar set "${set}". Available: ${AVATAR_SETS.join(', ')}`);
  let style = styles.get(set);
  if (!style) styles.set(set, (style = new Style(definition)));
  return style;
}

// The seed fixes the look; data/avatars.json holds the team's defaults under "*" and each person's
// own choices under their personId. Both belong to the team's set, so they are only applied with it.
const own = (personId: string) => sanitize(SETS[config.avatars.set], stored[personId]);

// `teamLook` draws with the team's set and narrows the pool to the team's defaults. Without it (the
// invented demo team) the default set is used as it comes.
export function avatarSvg(personId: string, { teamLook }: { teamLook: boolean }): string {
  const style = styleOf(teamLook ? config.avatars.set : DEFAULT_SET);
  const options = teamLook ? { ...stored['*'], ...own(personId) } : undefined;
  return new Avatar(style, { seed: personId, backgroundColor: [], ...options }).toString();
}

// Everything the picker in the single-file page needs to draw the same avatars in the browser.
export function avatarBoot(personIds: string[], { teamLook }: { teamLook: boolean }) {
  const set = teamLook ? config.avatars.set : DEFAULT_SET;
  styleOf(set);
  return {
    set,
    definition: SETS[set],
    pool: teamLook ? (stored['*'] ?? {}) : {},
    choices: Object.fromEntries(personIds.map((id) => [id, teamLook ? own(id) : {}])),
  };
}

export const avatarPath = (personId: string) => `/avatar/${encodeURIComponent(personId)}`;
