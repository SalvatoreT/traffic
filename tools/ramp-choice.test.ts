import { describe, expect, it } from 'vitest';
import { offRampLinks, rampRouteTally, splitByRamp, type RampFlow } from './lib/ramp-choice';

// Links: 0 mainline gate -> diverge node 1; 1 and 2 are two off-ramps (1 -> 2, 1 -> 3); 3 is a second link into node 1.
const cfg = { enabled: true, maxDetour: 1.3, minShare: 0.1 };
const ramps = [{ b: 1, from: 1 }, { b: 2, from: 1 }];
/** Routes loaded per flow, each repeated `n` times. */
const tally = (rows: [number[], number][][], rs = ramps) => {
  const t = rampRouteTally(rs, rows.length);
  rows.forEach((r, k) => { for (const [route, n] of r) for (let i = 0; i < n; i++) t.onRoute(k, route); });
  return t;
};

describe('ramp choice made upstream', () => {
  it('divides a flow over the ramps its assignment uses, in proportion to the shares, and names the other ramp as the alternative', () => {
    const flows: RampFlow[] = [{ origin: 0, destination: 9, vehPerHour: 100 }];
    const r = splitByRamp(flows, [80], tally([[[[0, 1], 3], [[0, 2], 1]]]), () => true, cfg);
    expect(r.flows).toHaveLength(2);
    expect(r.flows.map((f) => f.vehPerHour)).toEqual([60, 20]);
    expect(r.flows[0].via).toEqual({ a: 0, b: 1, maxDetour: 1.3, alternatives: [{ a: 0, b: 2 }] });
    expect(r.flows[1].via).toEqual({ a: 0, b: 2, maxDetour: 1.3, alternatives: [{ a: 0, b: 1 }] });
    expect(r.divided).toBe(1);
    expect(r.byRamp.get(1)).toBeCloseTo(60);
  });
  it('drops a ramp below the minimum share and gives its trips to the others', () => {
    const r = splitByRamp<RampFlow>([{ origin: 0, destination: 9, vehPerHour: 1 }], [50], tally([[[[0, 1], 19], [[0, 2], 1]]]), () => true, cfg);
    expect(r.flows).toHaveLength(1);
    expect(r.flows[0]).toMatchObject({ vehPerHour: 50, via: { a: 0, b: 1 } });
    expect(r.flows[0].via!.alternatives).toBeUndefined();
  });
  it('leaves other flows and flows that use no ramp unchanged except for the fitted volume, and puts the ramp before the movement of a flow that has one', () => {
    const flows: RampFlow[] = [{ origin: 5, destination: 9, vehPerHour: 10 }, { origin: 0, destination: 9, vehPerHour: 10, via: { a: 7, b: 8 } }, { origin: 0, destination: 4, vehPerHour: 10 }];
    const r = splitByRamp(flows, [11, 12, 13], tally([[[[0, 1], 1]], [[[0, 1], 1]], [[[0], 1]]]), (k) => k > 0, cfg);
    expect(r.flows.map((f) => [f.vehPerHour, f.via?.b, f.via?.then?.b])).toEqual([[11, undefined, undefined], [12, 1, 8], [13, undefined, undefined]]);
    expect(r.flows[1].via).toEqual({ a: 0, b: 1, maxDetour: 1.3, then: { a: 7, b: 8 } });
    expect(r.forced).toBe(1);
  });
  it('finds the freeway-class link that ends at each ramp surface node', () => {
    const links = [{ id: 0, from: 10, to: 1, class: 'motorway' }, { id: 1, from: 1, to: 2, class: 'motorway' }, { id: 2, from: 2, to: 3, class: 'primary' }];
    expect(offRampLinks([2], links, new Set(['motorway']))).toEqual([{ b: 1, from: 1 }]);
  });
  it('does not take a ramp link that starts at a surface node, and takes the first of two chained ramps on a path', () => {
    const links = [{ id: 0, from: 10, to: 1, class: 'motorway' }, { id: 1, from: 1, to: 2, class: 'motorway' }, { id: 2, from: 2, to: 3, class: 'motorway' }, { id: 3, from: 2, to: 4, class: 'residential' }, { id: 4, from: 3, to: 5, class: 'residential' }];
    expect(offRampLinks([2, 3], links, new Set(['motorway']))).toEqual([{ b: 1, from: 1 }]);
  });
  it('treats ramp links chained on one path as one physical ramp', () => {
    // 0 -> 1 -> (ramp link 1 ends at 2) -> (ramp link 2 ends at 3): the second link starts where the first ends
    const chained = [{ b: 1, from: 1 }, { b: 2, from: 2 }];
    const r = splitByRamp<RampFlow>([{ origin: 0, destination: 9, vehPerHour: 10 }], [40], tally([[[[0, 1, 2], 1]]], chained), () => true, cfg);
    expect(r.flows).toHaveLength(1);
    expect(r.flows[0].via).toEqual({ a: 0, b: 1, maxDetour: 1.3 });
    expect(r.divided).toBe(0);
    expect(r.byRamp.get(2)).toBeUndefined();
  });
  it('takes each ramp movement from the routes that make it, not from the union of all draws', () => {
    // Two draws reach ramp 1 through different feeders: link 0 on one, link 3 (from link 5) on the other.
    const r = splitByRamp<RampFlow>([{ origin: 0, destination: 9, vehPerHour: 10 }], [40], tally([[[[0, 1], 1], [[5, 3, 1], 1]]]), () => true, cfg);
    expect(r.flows.map((f) => [f.vehPerHour, f.via?.a, f.via?.b])).toEqual([[20, 0, 1], [20, 3, 1]]);
    expect(r.flows[1].via!.alternatives).toEqual([{ a: 0, b: 1 }]);
    expect(r.divided).toBe(0);
    expect(r.byRamp.get(1)).toBeCloseTo(40);
  });
});
