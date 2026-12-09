import type { WinterChange, WinterTier } from '@/recap/view';
import { ICICLE, ICE_INK, TICKET } from '@/ice/tiers';
import { IceTicket } from './ice';

// The winter for the boss strip, drawn with the ice step's own cubes and the same faceless ticket.
// The cube's thickness is how much of the week's starting ice is left; at none the ticket is free.
// The day adds motion: snow if the ice grew, drips if it shrank, a crack for a thaw. When the
// thickness changed since yesterday, yesterday's cube turns into today's as Today opens.
// All motion lives in CSS so reduced-motion settings can turn it off.

const ink = { stroke: ICE_INK, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const Flake = ({ x, y }: { x: number; y: number }) => <rect x={x} y={y} width="5" height="5" fill="#FFFFFF" {...ink} strokeWidth={1.6} />;
const Drop = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y} q-4 6 0 8.5 q4 -2.5 0 -8.5z`} fill={ICICLE} {...ink} strokeWidth={1.6} />;
function FreeTicket() {
  return (
    <>
      <ellipse cx="62" cy="118" rx="44" ry="5.5" fill={ICICLE} {...ink} strokeWidth={1.6} />
      <g className="winter-ticket">
        <g transform="rotate(-6 62 80)">
          <rect x="46" y="54" width="32" height="44" rx="3" fill={TICKET.card} {...ink} />
          <rect x="47.5" y="55.5" width="29" height="8" fill={TICKET.band} />
          <rect x="52" y="70" width="20" height="3" rx="1" fill={TICKET.lines} />
          <rect x="52" y="77" width="20" height="3" rx="1" fill={TICKET.lines} />
          <rect x="52" y="84" width="12" height="3" rx="1" fill={TICKET.lines} />
        </g>
      </g>
      <g className="winter-shards" fill={ICICLE} {...ink} strokeWidth={1.8}>
        <polygon points="24,112 32,100 38,112" />
        <polygon points="88,113 96,103 102,113" />
        <polygon points="30,92 36,84 40,94" />
        <polygon points="90,90 97,84 99,95" />
      </g>
    </>
  );
}

function Cube({ tier }: { tier: WinterTier }) {
  if (tier === 'free') return <FreeTicket />;
  return (
    <svg x="12" y="14" width="100" height="104" viewBox="0 0 100 104" overflow="visible">
      <IceTicket tier={tier} size={100} />
    </svg>
  );
}

export function WinterCube({ tier, was, change, thawed, size = 78 }: { tier: WinterTier; was: WinterTier; change: WinterChange; thawed: boolean; size?: number }) {
  const changed = was !== tier;
  const free = tier === 'free';
  return (
    <svg className={`winter is-${change}${thawed ? ' is-thawed' : ''}${changed ? ' is-changed' : ''}`} width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
      {free ? null : <ellipse cx="62" cy="120" rx="40" ry="4" fill={ICE_INK} opacity="0.12" />}
      {change === 'shrank' && !free ? <ellipse className="winter-puddle" cx="60" cy="118" rx="46" ry="5.5" fill={ICICLE} {...ink} strokeWidth={1.6} /> : null}
      {changed ? (
        <g className="winter-was">
          <Cube tier={was} />
        </g>
      ) : null}
      <g className="winter-now">
        <Cube tier={tier} />
      </g>
      {thawed && !free ? <polyline className="winter-crack" points="46,48 54,64 47,76 58,92 53,108" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} /> : null}
      {change === 'grew' ? (
        <g className="winter-snow">
          <Flake x={4} y={30} />
          <Flake x={114} y={20} />
          <Flake x={116} y={72} />
          <Flake x={2} y={86} />
        </g>
      ) : null}
      {change === 'shrank' && !free ? (
        <g className="winter-drips">
          <Drop x={22} y={104} />
          <Drop x={64} y={108} />
          <Drop x={98} y={98} />
        </g>
      ) : null}
    </svg>
  );
}
