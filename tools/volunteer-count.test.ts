import { describe, expect, it } from 'vitest';
import { assign, buildGraph, featureIndex, routeFeatures, type ALink, type ANode } from './lib/assign';
import { assigned, fitToCounts, DEFAULT_FIT } from './lib/fit-counts';
import { countStations, mapBlock, mapMovement, nodeStreets, fillMissing, tripEnds, type CNet, type CountConfig, type CountFile } from './lib/volunteer-count';

// A small grid with invented names: Pine Street runs north-south, crossed by Alder, Birch, Cedar and Dune Streets; Ridge Road is the arterial at its south end, Summit Road at its north end.
// Node ids: 0 = Pine/Ridge, 1 = Pine/Alder, 2 = Pine/Birch, 3 = Pine/Cedar, 4 = Pine/Summit; side nodes 5.. are the other ends of the cross streets.
function grid(): CNet & { nodes: (CNet['nodes'][number] & { control: string })[]; links: (CNet['links'][number] & { speedLimit: number; reverse?: number })[] } {
  const nodes = [0, 1, 2, 3, 4].map((i) => ({ id: i, x: 0, y: i * 100, control: 'uncontrolled' }));
  const links: (CNet['links'][number] & { speedLimit: number; reverse?: number })[] = [];
  const add = (from: number, to: number, name: string, fb: number) => links.push({ id: links.length, from, to, name, class: 'residential', length: 100, fromBearing: fb, toBearing: fb, speedLimit: 11, reverse: links.length % 2 === 0 ? links.length + 1 : links.length - 1 });
  for (let i = 0; i < 4; i++) { add(i, i + 1, 'Pine Street', 0); add(i + 1, i, 'Pine Street', 180); }
  // cross streets: Ridge Road at node 0 and Summit Road at node 4 (east side nodes), Alder at 1, Birch at 2, Cedar at 3
  const cross = [[0, 'Ridge Road'], [1, 'Alder Street'], [2, 'Birch Street'], [3, 'Cedar Street'], [4, 'Summit Road']] as const;
  for (const [i, nm] of cross) {
    nodes.push({ id: 5 + i, x: 100, y: i * 100, control: 'uncontrolled' });
    add(i, 5 + i, nm, 90); add(5 + i, i, nm, 270);
  }
  return { nodes, links };
}

const cfg: CountConfig = { file: '', weight: 1, uncertainFactor: 0.25, tolerancePct: 20, minMovementVeh: 25, movementWeight: 0.5, routeWeight: 0.5, holdoutEvery: 4, fullRouteEnds: ['Ridge Road', 'Summit Road'], arterials: ['Ridge Road', 'Summit Road'], middayFromPm: true, middayWeightFactor: 0.5 };
const names = ['Ridge Road', 'Alder Street', 'Birch Street', 'Cedar Street', 'Summit Road'];
const blocks = (dir: 'NB' | 'SB', period: 'am' | 'pm', v: number[], extra: Record<number, object> = {}) => v.map((x, i) => {
  const [a, b] = dir === 'NB' ? [names[i], names[i + 1]] : [names[3 - i + 1], names[3 - i]];
  return { street: 'Pine Street', between: [a, b] as [string, string], direction: dir, toward: b, period, vehicles: x, ...(extra[i] ?? {}) };
});
const file = (): CountFile => ({
  source: { id: 'test-count' },
  blocks: [...blocks('NB', 'pm', [100, 110, 120, 130]), ...blocks('SB', 'pm', [50, 60, 70, 80]), ...blocks('NB', 'am', [40, 41, 42, 43], { 1: { uncertain: true } })],
  turningMovements: [
    { at: ['Pine Street', 'Ridge Road'], period: 'pm', from: 'Ridge Road from east', to: 'Pine Street toward north', vehicles: 60, kind: 'turnOn' },
    { at: ['Pine Street', 'Ridge Road'], period: 'pm', from: 'Ridge Road from east', to: 'Pine Street toward south', vehicles: 3 },
    { at: ['Pine Street', 'Alder Street'], period: 'pm', from: 'Pine Street from south', to: 'Pine Street toward north', vehicles: 95 },
  ],
  fullRoute: { rows: [{ street: 'Pine Street', direction: 'NB', period: 'pm', vehicles: 40 }, { street: 'Pine Street', direction: 'SB', period: 'pm', vehicles: 20 }] },
});

describe('block mapping', () => {
  const net = grid(), ns = nodeStreets(net), nodes = new Map(net.nodes.map((n) => [n.id, n]));
  it('finds the directed link by street, cross streets and bearing', () => {
    const nb = mapBlock(file().blocks[1], net, ns, nodes), sb = mapBlock(file().blocks[5], net, ns, nodes);
    expect(net.links[nb.link!]).toMatchObject({ from: 1, to: 2 });
    expect(net.links[sb.link!]).toMatchObject({ from: 3, to: 2 });
    expect(nb.approx).toBe(false);
  });
  it('reports a block with no link and says why', () => {
    const r = mapBlock({ street: 'Pine Street', between: ['Alder Street', 'Dune Street'], direction: 'NB', period: 'pm', vehicles: 5 }, net, ns, nodes);
    expect(r.link).toBeNull();
    expect(r.reason).toMatch(/no Pine Street link runs between/);
    expect(mapBlock({ street: 'Elm Street', between: ['A', 'B'], direction: 'NB', period: 'pm', vehicles: 1 }, net, ns, nodes).reason).toMatch(/no link named Elm Street/);
  });
  it('maps a turning movement to its incoming and outgoing link', () => {
    const m = mapMovement(file().turningMovements[0], net, ns, nodes);
    expect(net.links[m.a!]).toMatchObject({ name: 'Ridge Road', to: 0 });
    expect(net.links[m.b!]).toMatchObject({ name: 'Pine Street', from: 0, to: 1 });
  });
});

describe('count stations', () => {
  const net = grid();
  const run = () => countStations(file(), net, cfg, { am: 'am', pm: 'pm', midday: 'mid' }, { am: 0.85, pm: 1, mid: 0.62 });
  it('makes one station per directed link with a target per period, midday scaled from the PM count', () => {
    const { stations, report } = run();
    const blk = stations.filter((s) => s.family === 'block');
    expect(report.blocks).toMatchObject({ total: 12, mapped: 12, unmapped: [] });
    expect(blk).toHaveLength(8);
    const first = blk.find((s) => net.links[s.links[0]].from === 0 && net.links[s.links[0]].name === 'Pine Street')!;
    expect(first.target).toMatchObject({ pm: 100, am: 40 });
    expect(first.target.mid).toBeCloseTo(62, 6);
    expect(first.weightByPeriod!.mid).toBe(0.5);
    expect(first.derived).toEqual(['mid']);
    expect(stations.filter((s) => s.family === 'movement').every((s) => s.derived?.[0] === 'mid')).toBe(true);
    expect(blk.find((s) => !s.target.mid)?.derived).toBeUndefined();
  });
  it('down-weights uncertain values and never holds them out', () => {
    const { stations } = run();
    const u = stations.find((s) => s.uncertain)!;
    expect(u.weight).toBe(0.25);
    expect(u.held).toBe(false);
  });
  it('holds out every fourth block along a street and direction, deterministically, never the last of a run', () => {
    const a = run().stations.filter((s) => s.held).map((s) => s.id), b = run().stations.filter((s) => s.held).map((s) => s.id);
    expect(a).toEqual(b);
    // a run of four blocks holds out position 1 (the second); the northbound one carries an uncertain AM value and stays in the fit
    expect(a).toHaveLength(1);
    expect(net.links[Number(a[0].replace('count block ', ''))]).toMatchObject({ from: 2, to: 1 });
  });
  it('makes a station of a car that goes straight onto a street of another name', () => {
    const f = file();
    f.turningMovements.push({ at: ['Pine Street', 'Birch Street'], period: 'pm', from: 'Pine Street from south', to: 'Birch Street (straight, east)', vehicles: 59 });
    const s = countStations(f, net, cfg, { am: 'am', pm: 'pm' }, { am: 0.85, pm: 1 }).stations.find((q) => q.family === 'movement' && q.target.pm === 59)!;
    expect(s.feature).toMatchObject({ kind: 'move' });
    expect(net.links[(s.feature as { b: number }).b]).toMatchObject({ name: 'Birch Street', from: 2 });
  });
  it('leaves out a movement the config excludes and says why', () => {
    const m = file().turningMovements[0];
    const { stations, report } = countStations(file(), net, { ...cfg, excludedMovements: [{ at: m.at, period: 'pm', from: m.from, to: m.to, reason: 'the digits do not add up' }] }, { am: 'am', pm: 'pm' }, { am: 0.85, pm: 1 });
    expect(stations.some((s) => s.family === 'movement' && s.target.pm === 60)).toBe(false);
    expect(report.movements.excluded).toBe(1);
    expect(report.notes.join('\n')).toMatch(/pm 60: not used, the digits do not add up/);
  });
  it.each(['excludedMovements', 'lowConfidenceMovements'] as const)('refuses an entry of %s that matches no counted movement', (key) => {
    const m = file().turningMovements[0];
    expect(() => countStations(file(), net, { ...cfg, [key]: [{ at: m.at, period: 'pm', from: m.from, to: 'Pine Street toward west', reason: 'x' }] }, { am: 'am', pm: 'pm' }, { am: 0.85, pm: 1 })).toThrow(new RegExp(`${key}: the count has no pm movement`));
  });
  it('keeps turn movements of at least the minimum and leaves out small tallies and straight movements', () => {
    const mv = run().stations.filter((s) => s.family === 'movement');
    expect(mv).toHaveLength(1);
    expect(mv[0].target).toMatchObject({ pm: 60 });
  });
  it('builds whole-street route constraints between the two ends', () => {
    const rt = run().stations.filter((s) => s.family === 'route');
    expect(rt).toHaveLength(2);
    const nbRoute = rt.find((s) => s.target.pm === 40)!;
    expect(nbRoute.feature).toEqual({ kind: 'path', first: 0, last: 6, links: [0, 2, 4, 6] });
    const features = [nbRoute.feature!], index = featureIndex(features);
    expect(routeFeatures([10, 0, 2, 4, 6, 16], features, index)).toEqual([0]);
    expect(routeFeatures([0, 2, 12, 13, 4, 6], features, index)).toEqual([]);
    expect(routeFeatures([2, 4, 6], features, index)).toEqual([]);
  });
  it('implies trip ends from entries, exits and through cars', () => {
    const f = file();
    f.accessPoints = [{ at: ['Ridge Road', 'Pine Street'], side: 's', period: 'pm', in: 100 }];
    const r = countStations(f, net, cfg, { am: 'am', pm: 'pm', midday: 'mid' }, { am: 0.85, pm: 1, mid: 0.62 });
    const e = tripEnds(r, net, { am: 'am', pm: 'pm' });
    expect(e.pm).toMatchObject({ entries: 100, exits: 80, through: 60 });
    expect(e.pm.destinations).toBe(40);
    expect(e.pm.origins).toBe(20);
  });
  it('keeps held route observations out of the indirect through share used to estimate trip ends', () => {
    const f = file();
    const periods = { am: 'am', pm: 'pm' };
    const volumes = { am: 0.85, pm: 1 };
    const options = { ...cfg, otherThrough: { entries: ['Ridge Road'], scale: 1 } };
    f.accessPoints = [{ at: ['Ridge Road', 'Pine Street'], side: 'south', period: 'pm', in: 100 }];
    f.routeDiagrams = [
      { street: 'Pine Street', direction: 'NB', period: 'pm', tableTotals: { enteringAtStart: 100, drivingEntireRoute: 40 } },
      { street: 'Pine Street', direction: 'SB', period: 'pm', tableTotals: { enteringAtStart: 50, drivingEntireRoute: 20 } },
      { period: 'pm', tableTotals: { enteringAtStart: 10, drivingEntireRoute: 10 } },
    ];
    const held = new Set(['count route 0>6']);
    const run = (withheld?: Set<string>) => tripEnds(countStations(f, net, options, periods, volumes, withheld), net, periods, options).pm;
    const training = run(held);
    expect(training.through).toBe(20 + 50 + 100 * 20 / 50);
    const shipped = run();
    expect(shipped.through).toBe(60 + 100 * 70 / 160);
    f.fullRoute!.rows[0].vehicles = 90;
    f.routeDiagrams[0].tableTotals = { enteringAtStart: 120, drivingEntireRoute: 90 };
    expect(run(held)).toEqual(training);
    expect(run()).not.toEqual(shipped);
  });
  it('estimates through for withheld routes as half the smaller end block, from nothing a held count can move', () => {
    const f = file();
    const periods = { am: 'am', pm: 'pm' };
    const volumes = { am: 0.85, pm: 1 };
    const options = { ...cfg, otherThrough: { entries: ['Ridge Road'], scale: 1 } };
    f.accessPoints = [{ at: ['Ridge Road', 'Pine Street'], side: 'south', period: 'pm', in: 100 }];
    f.routeDiagrams = [{ street: 'Pine Street', direction: 'NB', period: 'pm', tableTotals: { enteringAtStart: 100, drivingEntireRoute: 40 } }];
    const all = new Set(['count route 0>6', 'count route 7>1']);
    const run = (ff: CountFile) => tripEnds(countStations(ff, net, options, periods, volumes, all), net, periods, options).pm;
    const base = run(f);
    // NB: entry block 100, exit block 130; SB: entry 50, exit 80. No diagram is eligible, so the other-through share is the same estimate over the entry volume.
    const counted = 0.5 * 100 + 0.5 * 50;
    expect(counted).toBeGreaterThan(0);
    expect(base.through).toBeCloseTo(counted + (counted / (100 + 50)) * 100, 9);
    f.fullRoute!.rows[0].vehicles = 400;
    f.routeDiagrams[0].tableTotals = { enteringAtStart: 100, drivingEntireRoute: 99 };
    expect(run(f)).toEqual(base);
  });
  it('does not use the access-point count of an entry whose block is withheld', () => {
    const f = file();
    const periods = { am: 'am', pm: 'pm' };
    f.accessPoints = [{ at: ['Ridge Road', 'Pine Street'], side: 'south', period: 'pm', in: 500 }, { at: ['Summit Road', 'Pine Street'], side: 'north', period: 'pm', in: 60 }];
    const entries = (w?: Set<string>) => countStations(f, net, cfg, periods, { am: 0.85, pm: 1 }, w).report.entries;
    expect(entries().find((e) => e.link === 0)!.counted.pm).toBe(500);
    expect(entries(new Set(['count block 0'])).find((e) => e.link === 0)!.counted.pm).toBeNull();
  });

});

describe('entries not counted in a period', () => {
  it('fills a missing value from the other period with the ratio over the items counted in both', () => {
    const r = fillMissing([{ am: 50, pm: 100 }, { am: 30, pm: 60 }, { am: null, pm: 80 }, { am: 10, pm: null }]);
    expect(r.ratio!.amOverPm).toBeCloseTo(0.5, 9);
    expect(r.values[2].am).toBeCloseTo(40, 9);
    expect(r.values[3].pm).toBeCloseTo(20, 9);
    expect(r.filled).toEqual([{ index: 2, period: 'am' }, { index: 3, period: 'pm' }]);
  });
  it('leaves values at zero when no item is counted in both periods', () => {
    const r = fillMissing([{ am: 5, pm: null }, { am: null, pm: 9 }]);
    expect(r.ratio).toBeNull();
    expect(r.values).toEqual([{ am: 5, pm: 0 }, { am: 0, pm: 9 }]);
  });
  it('counts an entry that was counted only in the PM as an AM entry in the trip ends', () => {
    const net = grid(), f = file();
    f.accessPoints = [{ at: ['Ridge Road', 'Pine Street'], side: 's', period: 'pm', in: 100 }, { at: ['Ridge Road', 'Pine Street'], side: 's', period: 'am', in: 50 }, { at: ['Summit Road', 'Pine Street'], side: 'n', period: 'pm', in: 60 }];
    const r = countStations(f, net, cfg, { am: 'am', pm: 'pm', midday: 'mid' }, { am: 0.85, pm: 1, mid: 0.62 });
    const e = tripEnds(r, net, { am: 'am', pm: 'pm' });
    expect(e.am.entries).toBeCloseTo(80, 6);
    expect(e.am.filled.some((x) => x.includes('entering'))).toBe(true);
    expect(e.pm.entries).toBe(160);
  });
});

describe('route features in the assignment', () => {
  const net = grid();
  const nodes: ANode[] = net.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, control: 'uncontrolled' }));
  const links: ALink[] = net.links.map((l) => ({ id: l.id, from: l.from, to: l.to, length: l.length, speedLimit: 11, class: 'residential' }));
  const g = buildGraph(nodes, links, [], null);
  const flows = [{ origin: 5, destination: 9 }, { origin: 0, destination: 4 }];
  const link = (a: number, b: number) => links.findIndex((l) => l.from === a && l.to === b);
  it('records the share of routes with a movement or a path', () => {
    const feats = [{ kind: 'move' as const, a: link(5, 0), b: link(0, 1) }, { kind: 'path' as const, first: link(0, 1), last: link(3, 4), links: [0, 2, 4, 6] }];
    const a = assign(g, flows, 1, 0, feats);
    const sh = (k: number, f: number) => { for (let i = a.feat!.start[k]; i < a.feat!.start[k + 1]; i++) if (a.feat!.id[i] === f) return a.feat!.share[i]; return 0; };
    expect(sh(0, 0)).toBe(1);
    expect(sh(0, 1)).toBe(1);
    expect(sh(1, 0)).toBe(0);
    expect(sh(1, 1)).toBe(1);
  });
  it('fits a flow to a movement count', () => {
    const feats = [{ kind: 'move' as const, a: link(5, 0), b: link(0, 1) }];
    const a = assign(g, flows, 1, 0, feats);
    const cons = [{ id: 'm', kind: 'count', label: 'm', links: [], target: 30, feature: 0 }];
    expect(assigned(a, [10, 10], cons, links.length)[0]).toBeCloseTo(10, 6);
    const r = fitToCounts(a, [10, 10], ['local', 'local'], cons, links.length, { ...DEFAULT_FIT, hi: 5, uncounted: 'one' });
    expect(r.g[0]).toBeCloseTo(3, 2);
    expect(r.g[1]).toBe(1);
  });
});
