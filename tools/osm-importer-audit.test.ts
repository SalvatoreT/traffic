import { describe, expect, it } from 'vitest';
import { deriveStudyArea } from './lib/derive-study-area';
import { makeProjection, type Pt } from './lib/geo';
import { buildNetwork } from './lib/network';
import { applySignalObservations } from './lib/signal-obs';
import type { AreaConfig, NetLink, NetNode, OsmNode, OsmWay, Overpass } from './lib/types';

const ORIGIN = { lon: -122.26, lat: 37.84 };
const proj = makeProjection(ORIGIN.lon, ORIGIN.lat);
const bbox: AreaConfig['bbox'] = [...proj.inv(-6000, -6000), ...proj.inv(6000, 6000)] as AreaConfig['bbox'];
const ll = (p: Pt): [number, number] => proj.inv(p[0], p[1]) as [number, number];
const poly = (r: number): [number, number][] => [ll([-r, -r]), ll([r, -r]), ll([r, r]), ll([-r, r]), ll([-r, -r])];
const cfg: AreaConfig = { id: 't', name: 'T', extract: '', bbox, studyArea: poly(1000), junctionJoinRadius: 0 };

let nextId = 1;
const mk = (pts: Pt[], tags: Record<string, string>, tagged: Record<number, Record<string, string>> = {}, reuse: Record<number, number> = {}) => {
  const els: (OsmNode | OsmWay)[] = [];
  const ids = pts.map((p, i) => {
    if (reuse[i] !== undefined) return reuse[i];
    const id = nextId++;
    const [lon, lat] = ll(p);
    els.push({ type: 'node', id, lon, lat, ...(tagged[i] ? { tags: tagged[i] } : {}) });
    return id;
  });
  els.push({ type: 'way', id: nextId++, nodes: ids, tags });
  return { els, ids };
};
const link = (net: ReturnType<typeof buildNetwork>['network'], from: number, to: number): NetLink => {
  const f = net.nodes.find((n) => n.osmId === from)!;
  const t = net.nodes.find((n) => n.osmId === to)!;
  return net.links.find((l) => l.from === f.id && l.to === t.id)!;
};

describe('turn lanes', () => {
  // An eastbound one-way block between two two-way streets, closed by a return street so the pruning keeps it; with `clipped` the
  // one-way street continues past the bounding box.
  const fixture = (turnLanes: string, clipped: boolean) => {
    const main = mk([[0, 0], [200, 0], ...(clipped ? [[9000, 0] as Pt] : [])], { highway: 'residential', name: 'Main', oneway: 'yes', 'turn:lanes': turnLanes });
    const west = mk([[0, -200], [0, 0], [0, 200]], { highway: 'residential', name: 'West' }, {}, { 1: main.ids[0] });
    const east = mk([[200, -200], [200, 0], [200, 200]], { highway: 'residential', name: 'East' }, {}, { 1: main.ids[1] });
    const back = mk([[0, 200], [200, 200]], { highway: 'residential', name: 'Back' }, {}, { 0: west.ids[2], 1: east.ids[2] });
    const els = [...main.els, ...west.els, ...east.els, ...back.els];
    const { network } = buildNetwork(cfg, { elements: els } as Overpass);
    return link(network, main.ids[0], main.ids[1]);
  };
  it('attaches a left lane where the way truly ends', () => {
    expect(fixture('left|through', false).leftLanes).toBe(1);
  });
  it('does not attach it where a bounding-box clip cut the way', () => {
    expect(fixture('left|through', true).leftLanes).toBeUndefined();
  });
  it('splits lane tokens on semicolons: a lane is a left lane only if every token is left or reverse', () => {
    expect(fixture('left;reverse|through', false).leftLanes).toBe(1);
    expect(fixture('slight_left;left|through', false).leftLanes).toBe(1);
    expect(fixture('left;through|through', false).leftLanes).toBeUndefined();
  });
});

describe('directional stop signs at a shared junction node', () => {
  it('stops only the way that ends at the junction, not the through street', () => {
    const main = mk([[-200, 0], [0, 0], [200, 0]], { highway: 'residential', name: 'Main' }, { 1: { highway: 'stop', direction: 'forward' } });
    const minor = mk([[0, -200], [0, 0]], { highway: 'residential', name: 'Minor' }, {}, { 1: main.ids[1] });
    const els = [...main.els, ...minor.els];
    const { network } = buildNetwork(cfg, { elements: els } as Overpass);
    expect(link(network, minor.ids[0], main.ids[1]).stopAtEnd).toBe(true);
    expect(link(network, main.ids[0], main.ids[1]).stopAtEnd).toBe(false);
    expect(link(network, main.ids[2], main.ids[1]).stopAtEnd).toBe(false);
  });
});

describe('study area corner', () => {
  it('picks the crossing nearest the boundary streets, not the bounding-box center', () => {
    // West and east streets cross a dual carriageway on the south; the bounding box center lies far to the south-west.
    const els: (OsmNode | OsmWay)[] = [];
    const add = (pts: Pt[], name: string) => {
      const w = mk(pts, { highway: 'residential', name });
      els.push(...w.els);
    };
    add([[2000, 1900], [2000, 2600]], 'West');
    add([[2500, 1900], [2500, 2600]], 'East');
    add([[1900, 2500], [2600, 2500]], 'North');
    add([[1900, 2000], [2600, 2000]], 'South');
    add([[1900, 2040], [2600, 2040]], 'South');
    const b: AreaConfig['bbox'] = [...proj.inv(-2000, -2000), ...proj.inv(2600, 2700)] as AreaConfig['bbox'];
    const ring = deriveStudyArea({ elements: els } as Overpass, ['West', 'North', 'East', 'South'], b);
    const p = makeProjection((b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
    const ys = ring.map(([lon, lat]) => p.fwd(lon, lat)[1]);
    const outer = p.fwd(...ll([2000, 2000]))[1];
    expect(Math.min(...ys) - outer).toBeGreaterThan(30);
  });
});

describe('signal observation periods', () => {
  const node = (id: number, control: NetNode['control']): NetNode => ({ id, osmId: id, x: 0, y: 0, control, gate: false, inStudyArea: true });
  const l = (id: number, from: number, to: number, name: string, toBearing: number): NetLink => ({ id, osmWayId: id, from, to, name, class: 'residential', lanes: 1, speedLimit: 11, length: 50, geometry: [[0, 0], [1, 1]], reverse: null, stopAtEnd: false, humps: [], toBearing, inStudyArea: true } as unknown as NetLink);
  it('merges observations of one signal whose periods are listed in a different order', () => {
    const ns = [node(0, 'signal'), node(1, 'uncontrolled'), node(2, 'uncontrolled'), node(3, 'uncontrolled')];
    const ls = [l(0, 1, 0, 'Main Street', 90), l(1, 2, 0, 'Main Street', 270), l(2, 3, 0, 'Pine Street', 0)];
    const o = { at: ['Pine Street', 'Main Street'], approach: 'Main Street', cycleSeconds: 110, ownPhase: true, source: 'doc' };
    expect(applySignalObservations(ns, ls, [{ ...o, heading: 80, greenSeconds: 33, periods: ['pm', 'am'] }, { ...o, heading: 260, greenSeconds: 27, periods: ['am', 'pm'] }])).toEqual([]);
    expect(ns[0].signalTiming).toHaveLength(1);
    expect(ns[0].signalTiming![0].greens).toHaveLength(2);
  });
});
