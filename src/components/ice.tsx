import {
  CUBE_DEPTH_RATIO,
  FROZE_TODAY,
  ICE_CUBES,
  ICE_HIGHLIGHT_OPACITY,
  ICE_INK,
  ICE_SIZES,
  ICE_TIERS,
  ICICLE,
  REDUCED_BELOW,
  THAWED,
  TICKET,
  outlineFor,
  type CubeVariant,
  type IceTier,
} from '@/ice/tiers';

// Every ice drawing in the app. One object throughout: a voxel ice cube seen slightly from
// above-right. All colours and tier rules come from src/ice/tiers.ts.

const r1 = (n: number) => Math.round(n * 10) / 10;
// Strokes are given in screen pixels and do not scale with the drawing.
const fixed = { vectorEffect: 'non-scaling-stroke' } as const;

// A ticket card inside an ice cube. The frozen thing is a faceless ticket, never a character.
// `label` is for a drawing that stands alone, with no text beside it.
export function IceTicket({ tier, size, label }: { tier: IceTier; size: number; label?: string }) {
  const look = ICE_TIERS[tier];
  const full = size >= REDUCED_BELOW;
  const outline = outlineFor(size);
  const d = look.depth;
  const s = 84 - d; // side of the front face
  const y = 8 + d; // top of the front face
  const w = s * 0.52; // the ticket
  const h = s * 0.64;
  const tx = 6 + (s - w) / 2;
  const ty = y + (s - h) / 2 + 2;
  const band = <rect x={r1(tx + 1.1)} y={r1(ty + 1.1)} width={r1(w - 2.2)} height={r1(w * 0.21)} />;
  const textLine = (at: number, length: number) => <rect x={r1(tx + w * 0.162)} y={r1(ty + h * at)} width={r1(w * length)} height="2.6" rx="1" fill={TICKET.lines} />;

  return (
    <svg width={size} height={size} viewBox="0 0 100 104" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g stroke={ICE_INK} strokeWidth={outline} strokeLinejoin="round" {...fixed}>
        <polygon points={`6,${y} ${6 + d},8 90,8 ${90 - d},${y}`} fill={look.top} {...fixed} />
        <polygon points={`${6 + s},${y} 90,8 90,${8 + s} ${6 + s},92`} fill={look.side} {...fixed} />
      </g>
      <g opacity={look.ticketOpacity}>
        <rect x={r1(tx)} y={r1(ty)} width={r1(w)} height={r1(h)} rx="2" fill={TICKET.card} stroke={ICE_INK} strokeWidth={outline * 0.7} {...fixed} />
        <g fill={TICKET.band}>{band}</g>
        {full ? (
          <>
            {textLine(0.36, 0.68)}
            {textLine(0.53, 0.68)}
            {textLine(0.7, 0.42)}
          </>
        ) : null}
      </g>
      <rect x="6" y={y} width={s} height={s} rx="2" fill={look.front} fillOpacity={look.frontOpacity} stroke={ICE_INK} strokeWidth={outline} {...fixed} />
      {tier === 'deep' ? (
        // Under the darkest ice the card would vanish, so its silhouette and band are redrawn faintly on top.
        <g>
          <rect x={r1(tx)} y={r1(ty)} width={r1(w)} height={r1(h)} rx="2" fill={TICKET.card} fillOpacity="0.22" stroke={TICKET.card} strokeOpacity="0.75" strokeWidth={outline * 0.6} {...fixed} />
          <g fill={TICKET.band} opacity="0.6">{band}</g>
        </g>
      ) : null}
      <polygon points={`12,84 12,${r1(84 - s * 0.445)} ${r1(12 + s * 0.271)},${y + 6} ${r1(12 + s * 0.401)},${y + 6}`} fill="#FFFFFF" opacity={ICE_HIGHLIGHT_OPACITY} />
      {tier === 'frosted' && full ? (
        <>
          <polygon points={`7.6,${y + 1.6} 22,${y + 1.6} 7.6,${y + 16}`} fill="#FFFFFF" />
          <polygon points={`${4.4 + s},90.4 ${s - 12},90.4 ${4.4 + s},74`} fill="#FFFFFF" />
        </>
      ) : null}
      {tier === 'solid' ? (
        <>
          <polyline
            points={`${r1(6 + s * 0.62)},92 ${r1(6 + s * 0.7)},${r1(92 - s * 0.22)} ${r1(6 + s * 0.64)},${r1(92 - s * 0.34)} ${r1(6 + s * 0.76)},${r1(92 - s * 0.48)}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={outline * 0.75}
            strokeLinecap="round"
            {...fixed}
          />
          {full ? (
            <>
              <circle cx={r1(6 + s * 0.78)} cy={r1(y + s * 0.25)} r="3" fill="#FFFFFF" opacity="0.9" />
              <circle cx={r1(6 + s * 0.7)} cy={r1(y + s * 0.36)} r="2" fill="#FFFFFF" opacity="0.9" />
            </>
          ) : null}
        </>
      ) : null}
      {tier === 'deep' ? (
        <>
          {full ? <circle cx={r1(6 + s * 0.78)} cy={r1(y + s * 0.3)} r="3" fill="#FFFFFF" opacity="0.8" /> : null}
          <polygon points="4,27 23,7 91,7 92,13 74,33 66,33 63,42 59,33 35.7,33 32.4,39 27.8,33 14,33 11,38 4,33" fill="#FFFFFF" stroke={ICE_INK} strokeWidth={outline} strokeLinejoin="round" {...fixed} />
          <g fill={ICICLE} stroke={ICE_INK} strokeWidth={outline * 0.65} strokeLinejoin="round">
            <polygon points="13.9,92 21.9,92 17.9,101" {...fixed} />
            <polygon points="35,92 43,92 39,101" {...fixed} />
            <polygon points="54.8,92 62.8,92 58.8,101" {...fixed} />
          </g>
        </>
      ) : null}
    </svg>
  );
}

// The tier's display name, from the same tokens as the drawing.
export function TierLabel({ tier, className }: { tier: IceTier; className?: string }) {
  return <span className={className}>{ICE_TIERS[tier].label}</span>;
}

// --- The Long Winter row pieces. Geometry is in units of the cube's front face `f`.

const depthOf = (f: number) => r1(f * CUBE_DEPTH_RATIO);
const ROW_OUTLINE = 2.4;

function CubeShape({ x, top, f, variant, frozeToday }: { x: number; top: number; f: number; variant: CubeVariant; frozeToday?: boolean }) {
  const colours = ICE_CUBES[variant];
  const d = depthOf(f);
  const y = top + d;
  return (
    <g>
      <g stroke={ICE_INK} strokeWidth={ROW_OUTLINE} strokeLinejoin="round">
        <polygon points={`${x},${y} ${x + d},${top} ${x + f + d},${top} ${x + f},${y}`} fill={colours.top} {...fixed} />
        <polygon points={`${x + f},${y} ${x + f + d},${top} ${x + f + d},${top + f} ${x + f},${y + f}`} fill={colours.side} {...fixed} />
        <rect x={x} y={y} width={f} height={f} fill={colours.front} {...fixed} />
      </g>
      <polygon
        points={`${r1(x + f * 0.09)},${r1(y + f * 0.89)} ${r1(x + f * 0.09)},${r1(y + f * 0.44)} ${r1(x + f * 0.36)},${r1(y + f * 0.09)} ${r1(x + f * 0.49)},${r1(y + f * 0.09)}`}
        fill="#FFFFFF"
        opacity={ICE_HIGHLIGHT_OPACITY}
      />
      {frozeToday ? <rect x={r1(x + f * 0.09)} y={r1(y + f * 0.09)} width={r1(f * 0.82)} height={r1(f * 0.24)} fill={FROZE_TODAY} stroke={ICE_INK} strokeWidth={ROW_OUTLINE * 0.75} {...fixed} /> : null}
    </g>
  );
}

// A flat floor tile where a cube used to be: the cube's footprint.
function TileShape({ x, base, f, fresh }: { x: number; base: number; f: number; fresh: boolean }) {
  const d = depthOf(f);
  return <polygon points={`${x},${base} ${x + d},${base - d} ${x + f + d - 2},${base - d} ${x + f - 2},${base}`} fill={fresh ? THAWED.fresh : THAWED.earlier} stroke={ICE_INK} strokeWidth={ROW_OUTLINE} strokeLinejoin="round" {...fixed} />;
}

const PAD = 2;
const boxOf = (f: number) => ({ width: r1(f + depthOf(f) + PAD * 2), height: r1(f + depthOf(f) + PAD * 2) });

// A plain cube with no ticket.
export function IceCube({ variant, frozeToday, size = ICE_SIZES.cube }: { variant: CubeVariant; frozeToday?: boolean; size?: number }) {
  const box = boxOf(size);
  return (
    <svg width={box.width} height={box.height} viewBox={`0 0 ${box.width} ${box.height}`} aria-hidden="true">
      <CubeShape x={PAD} top={PAD} f={size} variant={variant} frozeToday={frozeToday} />
    </svg>
  );
}

export function ThawedTile({ fresh, size = ICE_SIZES.cube }: { fresh: boolean; size?: number }) {
  const box = boxOf(size);
  return (
    <svg width={box.width} height={box.height} viewBox={`0 0 ${box.width} ${box.height}`} aria-hidden="true">
      <TileShape x={PAD} base={box.height - PAD} f={size} fresh={fresh} />
    </svg>
  );
}

export type RowCube = { variant: CubeVariant; frozeToday: boolean };

// The boss: cubes (blockers first, as given) then thawed tiles, on one baseline. Always a single
// row; when it is too long for its container the whole row shrinks instead of wrapping.
export function LongWinterRow({ cubes, tiles, label, size = ICE_SIZES.cube }: { cubes: readonly RowCube[]; tiles: ReadonlyArray<{ fresh: boolean }>; label: string; size?: number }) {
  const box = boxOf(size);
  // Each cube stands a little apart, so part of its side face shows before the next one starts.
  const pitch = size + Math.round(depthOf(size) * 0.6);
  const tilesFrom = PAD + cubes.length * pitch + (cubes.length > 0 && tiles.length > 0 ? 8 : 0);
  const width = r1(tilesFrom + tiles.length * (pitch + 2) + depthOf(size) + PAD);
  return (
    <svg className="winter-row" viewBox={`0 0 ${width} ${box.height}`} style={{ maxWidth: width }} role="img" aria-label={label}>
      {cubes.map((cube, k) => (
        <CubeShape key={k} x={PAD + k * pitch} top={PAD} f={size} variant={cube.variant} frozeToday={cube.frozeToday} />
      ))}
      {tiles.map((tile, k) => (
        <TileShape key={k} x={tilesFrom + k * (pitch + 2)} base={box.height - PAD} f={size} fresh={tile.fresh} />
      ))}
    </svg>
  );
}

// Not ice yet, so both are drawn with a dashed outline: a ticket waiting for review ("cooling") and
// one that will frost over within days ("warning").
export function ForecastCube({ kind, size }: { kind: 'cooling' | 'warning'; size: number }) {
  if (kind === 'cooling') {
    const outline = { stroke: ICE_INK, strokeWidth: 2.2, strokeDasharray: '3.5 3', strokeLinejoin: 'round' as const };
    return (
      <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
        <polygon points="4,11 10,5 30,5 24,11" fill="#F2F9FF" {...outline} />
        <polygon points="24,11 30,5 30,25 24,31" fill="#DCEEFF" {...outline} />
        <rect x="4" y="11" width="20" height="20" fill="#FFFFFF" {...outline} />
        <rect x="9" y="15" width="10" height="12" fill={TICKET.card} stroke={ICE_INK} strokeWidth="1.6" />
        <rect x="9.8" y="15.8" width="8.4" height="2.6" fill={TICKET.band} />
      </svg>
    );
  }
  const outline = { stroke: ICE_INK, strokeWidth: 3.2, strokeDasharray: '7 5', strokeLinejoin: 'round' as const };
  return (
    <svg width={size} height={size} viewBox="0 0 100 104" aria-hidden="true">
      <polygon points="6,16 14,8 90,8 82,16" fill="#C6E4FF" {...outline} />
      <polygon points="82,16 90,8 90,84 82,92" fill="#A9D6FF" {...outline} />
      <rect x="24.2" y="31.7" width="39.5" height="48.6" rx="2" fill={TICKET.card} stroke={ICE_INK} strokeWidth="2.2" />
      <rect x="25.3" y="32.8" width="37.3" height="8.3" fill={TICKET.band} />
      <rect x="30.6" y="49.2" width="26.9" height="2.6" rx="1" fill={TICKET.lines} />
      <rect x="30.6" y="57.5" width="26.9" height="2.6" rx="1" fill={TICKET.lines} />
      <rect x="30.6" y="65.7" width="16.6" height="2.6" rx="1" fill={TICKET.lines} />
      <rect x="6" y="16" width="76" height="76" rx="2" fill="#E3F2FF" fillOpacity="0.45" {...outline} />
      <polygon points="12,84 12,50.2 32.6,22 42.5,22" fill="#FFFFFF" opacity={ICE_HIGHLIGHT_OPACITY} />
    </svg>
  );
}
