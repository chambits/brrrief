import { ICE_CUBES, ICE_INK } from '@/ice/tiers';

// Plain cubes for the step rail. The ice drawings themselves are in ice.tsx.

const CUBE_TONES = {
  yellow: { front: '#FFD23F', top: '#FFE68A', side: '#D9A800' },
  ice: ICE_CUBES.stuck,
  purple: { front: '#B49CFF', top: '#D6C9FF', side: '#8A6FE0' },
} as const;

export function CubeIcon({ tone }: { tone: keyof typeof CUBE_TONES }) {
  const { front, top, side } = CUBE_TONES[tone];
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
      <g stroke={ICE_INK} strokeWidth="2.4" strokeLinejoin="round">
        <polygon points="5,12 13,4 37,4 29,12" fill={top} />
        <polygon points="29,12 37,4 37,28 29,36" fill={side} />
        <rect x="5" y="12" width="24" height="24" fill={front} />
      </g>
      <polygon points="9,30 9,24 15.1,16 18.9,16" fill="#FFFFFF" opacity="0.45" />
    </svg>
  );
}
