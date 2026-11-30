import { describe, expect, it } from 'vitest';
import type { Assignment } from './lib/assign';
import { gatePriorStations, measuredShare } from './lib/demand-fit';
import { pooledStations } from './lib/through-membership';
import { DEFAULT_FIT, fitToCounts, type Constraint, type FlowType } from './lib/fit-counts';

/** A hand-made assignment: one route per flow, links listed with share 1. */
const asg = (routes: number[][], od: [number, number][] = routes.map(() => [0, 1])): Assignment => {
  const start = [0], link: number[] = [], share: number[] = [];
  for (const r of routes) { link.push(...r); share.push(...r.map(() => 1)); start.push(link.length); }
  return { start: Int32Array.from(start), link: Int32Array.from(link), share: Float32Array.from(share), routable: Uint8Array.from(routes.map(() => 1)), origin: Int32Array.from(od.map((x) => x[0])), destination: Int32Array.from(od.map((x) => x[1])) };
};
const types: FlowType[] = ['local', 'local'];

describe('guard cut of uncounted flows (E4)', () => {
  it('keeps an uncounted flow at its lower bound where the counted flows alone exceed the limit', () => {
    // flow 0 uses links 0 and 1 and is counted on link 1 (120 veh/h); flow 1 uses only link 0, limited to 100
    const a = asg([[0, 1], [0]]);
    const cons: Constraint[] = [{ id: 'c', kind: 'count', label: 'c', links: [1], target: 120 }];
    const limit = [100, Infinity];
    const r = fitToCounts(a, [120, 10], types, cons, 2, { ...DEFAULT_FIT, uncounted: 'one' }, undefined, { limit, weight: 0.01 });
    expect(r.g[1]).toBeGreaterThanOrEqual(DEFAULT_FIT.lo * (1 - 1e-9));
  });
});

describe('gate prior ceilings on near-zero totals (E4)', () => {
  it('makes no ceiling station for a direction whose static total is below the floor', () => {
    const st = gatePriorStations('pm', [{ origin: 0, destination: 2, vehPerHour: 1e-9 }], [], { tolerancePct: 0, weight: 10, gateIds: [0, 2] }, () => 'x');
    expect(st).toEqual([]);
  });
});

describe('stations held by a share constraint (E5)', () => {
  it('stops on tolerance and names the share constraint as opposing', () => {
    // flow 0 (numerator) and flow 1 (complement) cross link 1; a count on link 0 (flow 0 only) asks for 300 while the share asks for 25% from flow 0
    const a = asg([[0, 1], [2, 1]]);
    const cons: Constraint[] = [
      { id: 'count', kind: 'count', label: 'count', links: [0], target: 300 },
      { id: 'share', kind: 'share', label: 'share', links: [], target: 0.25, ratio: { flows: [0, 1], den: [1, 1], num: [1, 0] } },
    ];
    const r = fitToCounts(a, [100, 100], types, cons, 3, { ...DEFAULT_FIT, maxIter: 2000, damping: 0.2 });
    expect(r.stoppedBy).toBe('tolerance');
    expect(r.iterations).toBeLessThan(2000);
    const c = r.conflicts.find((x) => x.id === 'count')!;
    expect(c.logErr).toBeGreaterThan(DEFAULT_FIT.tol);
    expect(c.opposing.map((o) => o.id)).toContain('share');
  });
});

describe('simulated offered trips (E6)', () => {
  const flows = [{ origin: 1, destination: 2, vehPerHour: 10 }];
  it('takes the denominator of a pair absent from trips from the runs\' simulated volume', () => {
    const m = { runs: 30, source: 't', hits: { s: { '1>2': 5 } }, trips: {}, simulated: { '1>2': 30 * 1 } };
    const use = measuredShare(new Float64Array(1), flows, m, 's', 5, () => false, () => false);
    expect(use[0]).toBeCloseTo(5 / (30 + 5), 9);
  });
  it('keeps the old denominator for a file without the simulated table', () => {
    const m = { runs: 30, source: 't', hits: { s: { '1>2': 5 } }, trips: {} };
    expect(measuredShare(new Float64Array(1), flows, m, 's', 5, () => false, () => false)[0]).toBeCloseTo(5 / (300 + 5), 9);
  });
  it('pools every simulated car pair, hit or not', () => {
    const sod = (seed: number) => ({ period: 'pm', seed, minutes: 60, blocks: [], features: [{ id: 's', trips: [[1, 2, 1]] as [number, number, number][] }], links: [] });
    const m = pooledStations([{ label: 'i0', flows: [{ origin: 1, destination: 2, vehPerHour: 1 }, { origin: 3, destination: 4, vehPerHour: 2 }], sod: [sod(1), sod(2)] }]);
    expect(m.trips).toEqual({ '1>2': 2 });
    expect(m.simulated).toEqual({ '1>2': 2, '3>4': 4 });
  });
});
