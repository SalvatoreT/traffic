import { describe, expect, it } from 'vitest';
import { SIM_ROUTE_PARAMS, assignMsa, buildGraph, type ALink, type ANode, type Graph, type Pt } from './lib/assign';

const node = (id: number, x: number, y: number, gate = false): ANode => ({ id, x, y, control: 'uncontrolled', gate });
const link = (id: number, from: number, to: number, geometry: Pt[], extra: Partial<ALink> = {}): ALink => {
  let length = 0;
  for (let i = 1; i < geometry.length; i++) length += Math.hypot(geometry[i][0] - geometry[i - 1][0], geometry[i][1] - geometry[i - 1][1]);
  return { id, from, to, geometry, length, speedLimit: 10, class: 'secondary', ...extra };
};
const movement = (g: Graph, a: number, b: number) => {
  for (let m = g.mvStart[a]; m < g.mvStart[a + 1]; m++) if (g.mvTo[m] === b) return m;
  return -1;
};

describe('turn class from leg bearings (E1)', () => {
  // A staggered junction: the side street's link is drawn along the through street for its first 30 m, so its local tangent says
  // "straight on" while its leg bearing (from the importer) says it leaves to the west.
  const nodes = [node(0, 0, -100), node(1, 0, 0), node(2, 0, 100), node(3, -100, 30), node(4, -60, -40)];
  const links = [
    link(0, 0, 1, [[0, -100], [0, 0]], { fromBearing: 0, toBearing: 0 }),
    link(1, 1, 2, [[0, 0], [0, 100]], { fromBearing: 0, toBearing: 0 }),
    link(2, 1, 3, [[0, 0], [0, 30], [-100, 30]], { fromBearing: 270, toBearing: 270 }),
    // drawn leaving to the west, but the street runs back south-southwest: a U-turn by its bearing
    link(3, 1, 4, [[0, 0], [-20, 0], [-60, -40]], { fromBearing: 185, toBearing: 225 }),
  ];
  const g = buildGraph(nodes, links, [], null);
  it('charges the left-turn penalty where the bearings say left', () => {
    const m = movement(g, 0, 2);
    expect(m).toBeGreaterThanOrEqual(0);
    expect(g.mvCost[m]).toBeGreaterThanOrEqual(SIM_ROUTE_PARAMS.turnLeftS);
    expect(g.mvCost[movement(g, 0, 1)]).toBeLessThan(SIM_ROUTE_PARAMS.turnLeftS);
  });
  it('bans a movement the simulator classes as a U-turn', () => {
    expect(movement(g, 0, 3)).toBe(-1);
  });
});

describe('curb-pinned first and last blocks (E2)', () => {
  // Local origin 0 with two nearly equal first blocks to gate 3.
  const nodes = [node(0, 0, 0), node(1, 100, 10), node(2, 100, -10), node(3, 200, 0, true)];
  const links = [
    link(0, 0, 1, [[0, 0], [100, 10]]),
    link(1, 0, 2, [[0, 0], [100, -10.5]]),
    link(2, 1, 3, [[100, 10], [200, 0]]),
    link(3, 2, 3, [[100, -10.5], [200, 0]]),
  ];
  it('starts every perceived route on the noiseless first block', () => {
    const g = buildGraph(nodes, links, [], null);
    const firsts = new Set<number>();
    let n = 0;
    assignMsa(g, [{ origin: 0, destination: 3 }], [100], {
      iterations: 1, drawsPerPass: 60, alpha: 0, beta: 4, dispersion: 1, capacity: [Infinity, Infinity, Infinity, Infinity],
      onRoute: (_k, r) => { firsts.add(r[0]); n++; },
    });
    expect(n).toBe(60);
    expect([...firsts]).toEqual([0]);
  });
  it('leaves a gate-to-gate flow free to choose its first link', () => {
    const g = buildGraph(nodes.map((x) => ({ ...x, gate: true })), links, [], null);
    const firsts = new Set<number>();
    assignMsa(g, [{ origin: 0, destination: 3 }], [100], {
      iterations: 1, drawsPerPass: 60, alpha: 0, beta: 4, dispersion: 1, capacity: [Infinity, Infinity, Infinity, Infinity],
      onRoute: (_k, r) => firsts.add(r[0]),
    });
    expect(firsts.size).toBe(2);
  });
});
