import { describe, expect, it } from 'vitest';
import { ICE_TIERS, ICE_TIER_ORDER, outlineFor, tierForDays } from './tiers';

describe('ice tiers', () => {
  it('changes tier exactly on the boundaries', () => {
    expect([6, 7, 13, 14, 29, 30, 59, 60].map(tierForDays)).toEqual([null, 'frosted', 'frosted', 'frozen', 'frozen', 'solid', 'solid', 'deep']);
  });

  it('gets deeper, more opaque and hides more of the ticket with each tier', () => {
    const looks = ICE_TIER_ORDER.map((tier) => ICE_TIERS[tier]);
    for (let k = 1; k < looks.length; k++) {
      expect(looks[k].depth).toBeGreaterThan(looks[k - 1].depth);
      expect(looks[k].frontOpacity).toBeGreaterThan(looks[k - 1].frontOpacity);
      expect(looks[k].ticketOpacity).toBeLessThan(looks[k - 1].ticketOpacity);
    }
  });

  it('keeps the outline at 3px, 2.5px and 2px across the size scale', () => {
    expect([96, 92, 64, 52, 38, 30].map(outlineFor)).toEqual([3, 3, 3, 2.5, 2.5, 2]);
  });
});
