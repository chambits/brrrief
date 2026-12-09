import type { Metadata } from 'next';
import { IceCube, IceTicket, LongWinterRow, ThawedTile, TierLabel } from '@/components/ice';
import { ICE_TIERS, ICE_TIER_ORDER } from '@/ice/tiers';

export const metadata: Metadata = { title: 'Ice preview' };

// Every tier at every size of the scale, on sky and on white, plus the Long Winter row pieces.
const SIZES = [96, 64, 52, 38, 30];
const GROUNDS = [
  { name: 'On sky', color: '#E6F3FF' },
  { name: 'On white', color: '#FFFFFF' },
];

export default function IcePreviewPage() {
  return (
    <main className="preview">
      <h1 className="h2">Ice system preview</h1>
      <p className="small">Four tiers at five sizes. Under 44px the drawing drops the ticket lines, bubbles and frost corners.</p>
      {GROUNDS.map((ground) => (
        <section key={ground.name} className="preview-ground" style={{ background: ground.color }}>
          <div className="eyebrow">{ground.name}</div>
          {ICE_TIER_ORDER.map((tier) => (
            <div key={tier} className="preview-tier">
              <div className="preview-name">
                <TierLabel tier={tier} className="display" />
                <span className="small">{ICE_TIERS[tier].days}</span>
              </div>
              {SIZES.map((size) => (
                <figure key={size}>
                  <IceTicket tier={tier} size={size} label={`${ICE_TIERS[tier].label}, ${size} pixels`} />
                  <figcaption>{size}px</figcaption>
                </figure>
              ))}
            </div>
          ))}
          <div className="preview-tier">
            <div className="preview-name">
              <span className="display">Row pieces</span>
              <span className="small">27px</span>
            </div>
            <figure><IceCube variant="stuck" /><figcaption>stuck</figcaption></figure>
            <figure><IceCube variant="blocker" /><figcaption>blocker</figcaption></figure>
            <figure><IceCube variant="blocker" frozeToday /><figcaption>froze today</figcaption></figure>
            <figure><ThawedTile fresh /><figcaption>thawed since last brief</figcaption></figure>
            <figure><ThawedTile fresh={false} /><figcaption>thawed earlier</figcaption></figure>
          </div>
          <div className="preview-row">
            <LongWinterRow
              label="Example row: 3 blockers, 7 stuck, 3 thawed"
              cubes={[{ variant: 'blocker', frozeToday: true }, { variant: 'blocker', frozeToday: false }, { variant: 'blocker', frozeToday: false }, ...Array.from({ length: 7 }, () => ({ variant: 'stuck' as const, frozeToday: false }))]}
              tiles={[{ fresh: true }, { fresh: false }, { fresh: false }]}
            />
          </div>
        </section>
      ))}
    </main>
  );
}
