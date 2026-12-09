// The Brrrief logo: a wordmark whose three r's shiver, and an ice-cube mark with a ticket inside.
// The mark's drawing is the same as public/brrrief-mark.svg and the site icon.

type Props = {
  variant?: 'wordmark' | 'mark' | 'lockup';
  onInk?: boolean;
  /** Font size of the wordmark in px. The mark is drawn at about 1.1 times this. */
  size?: number;
};

const MIN_WORDMARK_SIZE = 18;

const shiverLines = (
  <>
    <line x1="8" y1="6" x2="2" y2="9" />
    <line x1="8" y1="15" x2="1" y2="15" />
    <line x1="8" y1="24" x2="2" y2="21" />
  </>
);

function Mark({ size, labelled }: { size: number; labelled: boolean }) {
  return (
    <svg className="brrrief-mark" width={size} height={size} viewBox="0 0 32 32" role={labelled ? 'img' : undefined} aria-label={labelled ? 'Brrrief' : undefined} aria-hidden={labelled ? undefined : true}>
      <polygon points="3,9 8,4 29,4 24,9" fill="#D6ECFF" stroke="#1F2340" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="24,9 29,4 29,24 24,29" fill="#7FB3E8" stroke="#1F2340" strokeWidth="2" strokeLinejoin="round" />
      <rect x="9" y="12" width="9" height="12" fill="#FFFFFF" stroke="#1F2340" strokeWidth="1.6" />
      <rect x="9.8" y="12.8" width="7.4" height="2.6" fill="#FFD23F" />
      <rect x="3" y="9" width="21" height="20" fill="#A9D6FF" fillOpacity="0.55" stroke="#1F2340" strokeWidth="2" />
      <polygon points="5,26 5,18 12,11 15,11" fill="#FFFFFF" opacity="0.6" />
    </svg>
  );
}

export function Logo({ variant = 'lockup', onInk = false, size = 24 }: Props) {
  const markSize = Math.round(size * 1.1);
  // Below the minimum wordmark size the mark stands alone.
  if (variant === 'mark' || size < MIN_WORDMARK_SIZE) return <Mark size={markSize} labelled />;

  return (
    <span className={onInk ? 'brrrief on-ink' : 'brrrief'} role="img" aria-label="Brrrief" style={{ fontSize: size }}>
      {variant === 'lockup' ? <Mark size={markSize} labelled={false} /> : null}
      <span aria-hidden="true">b</span>
      <svg className="brrrief-lines" viewBox="0 0 10 30" aria-hidden="true">
        {shiverLines}
      </svg>
      <span className="brrrief-r r1" aria-hidden="true">r</span>
      <span className="brrrief-r r2" aria-hidden="true">r</span>
      <span className="brrrief-r r3" aria-hidden="true">r</span>
      <svg className="brrrief-lines flip" viewBox="0 0 10 30" aria-hidden="true">
        {shiverLines}
      </svg>
      <span aria-hidden="true">ief</span>
    </span>
  );
}
