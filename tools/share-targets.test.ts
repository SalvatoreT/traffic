import { describe, expect, it } from 'vitest';
import { withoutRampShares, type Targets } from './lib/share-targets';

const t: Targets = {
  selectLink: [{ street: 'Pine Street', direction: 'NB', from: [{ via: 'freeway', share: 0.47 }] }],
  freewayRamp: { ontoFreewayFromNorth: [{ via: 'Pine Street', share: 0.08 }, { via: 'Elm Street', share: 0.1 }], fromFreewayGoingNorth: [{ via: 'Pine Street', share: 0.08 }] },
};

describe('ramp shares left out of the fit', () => {
  it('drops the named street in both directions and keeps the select-link shares', () => {
    const notes: string[] = [], r = withoutRampShares(t, [{ via: 'pine street', reason: 'it contradicts the counts' }], notes);
    expect(r.freewayRamp).toMatchObject({ ontoFreewayFromNorth: [{ via: 'Elm Street', share: 0.1 }], fromFreewayGoingNorth: [] });
    expect(r.selectLink).toBe(t.selectLink);
    expect(t.freewayRamp!.ontoFreewayFromNorth).toHaveLength(2);
    expect(notes).toEqual(['ramp shares via pine street (2) are left out of the fit: it contradicts the counts']);
  });
  it('returns the targets as they are without an exclusion and refuses one that matches nothing', () => {
    expect(withoutRampShares(t, undefined)).toBe(t);
    expect(() => withoutRampShares(t, [{ via: 'Oak Street', reason: 'x' }])).toThrow(/no ramp share via Oak Street/);
  });
});
