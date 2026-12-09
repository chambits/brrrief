// The ice system's single source of truth: when a ticket freezes, what each tier is called and
// how it is drawn. No component hard-codes a tier colour.

export type IceTier = 'frosted' | 'frozen' | 'solid' | 'deep';

export const ICE_TIER_ORDER: readonly IceTier[] = ['frosted', 'frozen', 'solid', 'deep'];

export function tierForDays(days: number): IceTier | null {
  if (days >= 60) return 'deep';
  if (days >= 30) return 'solid';
  if (days >= 14) return 'frozen';
  if (days >= 7) return 'frosted';
  return null; // not frozen: draw no ice
}

type TierLook = {
  label: string;
  days: string;
  // How far the cube goes back, in a 100-unit box. Thicker ice is deeper.
  depth: number;
  front: string;
  frontOpacity: number;
  top: string;
  side: string;
  // The ticket fades as the ice thickens.
  ticketOpacity: number;
};

export const ICE_TIERS: Record<IceTier, TierLook> = {
  frosted: { label: 'Frosted', days: '7–13 days', depth: 8, front: '#E3F2FF', frontOpacity: 0.45, top: '#C6E4FF', side: '#A9D6FF', ticketOpacity: 1 },
  frozen: { label: 'Frozen', days: '14–29 days', depth: 12, front: '#A9D6FF', frontOpacity: 0.62, top: '#D3EBFF', side: '#7FB3E8', ticketOpacity: 0.85 },
  solid: { label: 'Frozen solid', days: '30–59 days', depth: 16, front: '#8EC5FF', frontOpacity: 0.84, top: '#BFE0FF', side: '#5F98D6', ticketOpacity: 0.55 },
  deep: { label: 'Deep freeze', days: '60+ days', depth: 18, front: '#4F86CF', frontOpacity: 0.9, top: '#FFFFFF', side: '#3A6DB5', ticketOpacity: 0.35 },
};

// Shared by every tier.
export const ICE_INK = '#1F2340';
export const ICE_HIGHLIGHT_OPACITY = 0.55;
export const TICKET = { card: '#FFFFFF', band: '#FFD23F', lines: '#9AA3C7' } as const;
export const ICICLE = '#A9D6FF';

// Plain cubes for the Long Winter row, where each cube is one ticket in a crowd.
export const ICE_CUBES = {
  stuck: { front: '#A9D6FF', top: '#D6ECFF', side: '#7FB3E8' },
  blocker: { front: '#5B8FD6', top: '#8EC5FF', side: '#3A6DB5' },
} as const;
export type CubeVariant = keyof typeof ICE_CUBES;
export const FROZE_TODAY = '#FFD23F';
export const THAWED = { fresh: '#5FD9A6', earlier: '#CDE6FF' } as const;

// The row cubes share the ticket cubes' viewpoint. They take the deepest tier's depth-to-front
// ratio: at 27px a shallower cube loses its top and side faces and reads as a flat tile.
export const CUBE_DEPTH_RATIO = ICE_TIERS.deep.depth / (84 - ICE_TIERS.deep.depth);

// The one size scale. A new place that needs ice picks the nearest of these.
export const ICE_SIZES = { ice: 76, iceSmall: 60, row: 52, legend: 34, teaser: 30, cube: 27 } as const;

// Under this size the drawing drops its fine detail.
export const REDUCED_BELOW = 44;

// The outline stays visually constant however small the drawing gets.
export const outlineFor = (size: number) => (size >= 64 ? 3 : size >= 38 ? 2.5 : 2);
