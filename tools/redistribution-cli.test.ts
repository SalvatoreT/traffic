import { describe, expect, it } from 'vitest';
import { parseSeeds } from './lib/redistribution-cli';
import { itemLabel } from './lib/redistribution-label';
import { parseArgs } from './lib/simulate-report';

describe('redistribution item labels', () => {
  it('maps a decoded intervention through ban sets to its change label', () => {
    const changes = [{ type: 'ban_set', label: 'Turn bans at A', bans: 3 }, { type: 'modal_filter', label: 'Filter on B' }] as never;
    expect(itemLabel(changes, 2, 'turn_ban')).toBe('Turn bans at A');
    expect(itemLabel(changes, 3, 'modal_filter')).toBe('Filter on B');
    expect(itemLabel(changes, 4, 'speed_limit')).toBe('speed_limit');
  });
});

describe('simulate --redistribution arguments', () => {
  it('reads seed lists and ranges', () => {
    expect(parseSeeds('1-10')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(parseSeeds('3,1,3')).toEqual([3, 1]);
    expect(() => parseSeeds('a')).toThrow(/--seeds/);
    expect(() => parseSeeds('5-1')).toThrow(/range/);
  });

  it('accepts the diagnostic options only with --redistribution', () => {
    const a = parseArgs(['--redistribution', '--closure', 'mn,9q9p3fr7b5', '--seeds', '1-10', '--jobs', '2', '--cohort', 'crossings', '--streets', '63rd Street, Dana Street']);
    expect(a).toMatchObject({ redistribution: true, closure: 'mn,9q9p3fr7b5', seeds: '1-10', jobs: 2, cohort: 'crossings', streets: ['63rd Street', 'Dana Street'] });
    expect(() => parseArgs(['--closure', 'mn,9q9p3fr7b5'])).toThrow(/go with --redistribution/);
    expect(() => parseArgs(['--redistribution', '--cohort', 'all'])).toThrow(/direct or crossings/);
    expect(() => parseArgs(['--redistribution', '--interventions', 'x.json'])).toThrow(/--link/);
  });
});
