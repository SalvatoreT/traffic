import { applySignalObservations } from './signal-obs';
import { straightenLink } from '../../src/lib/junctionends';
import { MinHeap } from './assign';
import {
  cumulative,
  distToRing,
  makeProjection,
  pointAlong,
  pointInPolygon,
  polylineLength,
  round1,
  type Pt,
} from './geo';
import { bikeTags, hasSidewalk, isMarkedCrossing } from './attrs';
import type {
  AreaConfig,
  LinkClass,
  NetLink,
  NetNode,
  Network,
  NodeControl,
  OsmNode,
  OsmRelation,
  OsmWay,
  Overpass,
  TurnBan,
} from './types';

export const CLASS_MAP: Record<string, LinkClass> = {
  motorway: 'motorway',
  motorway_link: 'motorway',
  primary: 'primary',
  primary_link: 'primary',
  secondary: 'secondary',
  secondary_link: 'secondary',
  tertiary: 'tertiary',
  tertiary_link: 'tertiary',
  residential: 'residential',
  unclassified: 'residential',
  living_street: 'residential',
  service: 'service',
};

export const DEFAULT_SPEED_MPH: Record<LinkClass, number> = {
  motorway: 65,
  primary: 30,
  secondary: 30,
  tertiary: 25,
  residential: 25,
  service: 15,
};

export const DEFAULT_LANES: Record<LinkClass, number> = {
  motorway: 2,
  primary: 2,
  secondary: 1,
  tertiary: 1,
  residential: 1,
  service: 1,
};

export const PARAMS = {
  rampSpeedMph: 35,
  signalReachM: 30,
  stopReachM: 60,
  gateEdgeM: 60,
  /** Two T-junctions of a same-named cross street on opposite sides of an undivided street within this distance (m) along it are one intersection. */
  staggeredJoinRadiusM: 35,
  /** Mainline gates of one freeway direction whose stub ends lie within this distance (single linkage) are one gate. */
  freewayGateMergeM: 80,
  boundaryReachM: 8,
  junctionJoinRadiusM: 20,
  /** Clusters of two or more signal nodes joined by short two-way links are one intersection up to this radius (offset signals on a wide junction, a five-leg crossing). */
  signalJoinRadiusM: 40,
  /** A marked crosswalk within this distance of a junction belongs to the junction, not to the link. */
  crossingAtJunctionM: 15,
  minLinkM: 0.5,
  mph: 0.44704,
  kph: 1 / 3.6,
  humpTags: ['hump', 'bump', 'table', 'cushion'],
  skipServices: ['parking_aisle', 'driveway', 'drive-through'],
  skipAccess: ['private', 'no'],
};

interface Run {
  way: OsmWay;
  cls: LinkClass;
  nodes: number[];
  xy: Pt[];
  cum: number[];
  fwd: boolean;
  bwd: boolean;
  lanesF: number;
  lanesB: number;
  speedF: number;
  speedB: number;
  name: string;
  bikeF: boolean;
  bikeB: boolean;
  bikeRoute: boolean;
  sidewalk: boolean;
}

interface Link {
  osmWayId: number;
  /** Every OSM way merged into this link (turn restrictions name ways, not links). */
  ways: number[];
  from: number;
  to: number;
  rev: Link | null;
  name: string;
  cls: LinkClass;
  lanes: number;
  speed: number;
  geometry: Pt[];
  stopAtEnd: boolean;
  humps: number[];
  bikeLane: boolean;
  bikeRoute: boolean;
  sidewalk: boolean;
  crossings: number[];
  /** Lanes marked left-turn only in `turn:lanes` at the end of the link (0 when unknown). */
  leftLanes: number;
  /** Where the link began / ended before the junction join moved that end to the cluster centroid. */
  fromPt?: Pt;
  toPt?: Pt;
  alive: boolean;
}

/** Distance along a link used to measure how it leaves or reaches a junction (m); same value as `LEG_PROBE_M` in the simulator and the UI. */
const LEG_PROBE_M = 25;

/**
 * Bearing (degrees clockwise from north) of the chord from a link's end to the point `LEG_PROBE_M` along it, or to its far end if
 * shorter, in the direction of travel. `anchor` replaces the end point itself (the position before a junction join moved it).
 */
function endBearing(geometry: Pt[], atStart: boolean, anchor?: Pt): number {
  const g = atStart ? [...geometry] : [...geometry].reverse();
  if (anchor) g[0] = anchor;
  const q = pointAlong(g, Math.min(LEG_PROBE_M, polylineLength(g)));
  const dx = q[0] - g[0][0];
  const dy = q[1] - g[0][1];
  if (Math.hypot(dx, dy) < 0.5) return 0;
  const away = (Math.atan2(dx, dy) * 180) / Math.PI;
  return round1((((atStart ? away : away + 180) % 360) + 360) % 360);
}

interface Segment {
  run: Run;
  a: number;
  b: number;
  fwdLink?: Link;
  bwdLink?: Link;
}

export interface BuildStats {
  promotedSignals: number;
  stopsIgnoredFar: number;
  stopsUnattributed: number;
  humpsAtJunction: number;
  prunedLinks: number;
  gateCandidates: number;
  merged: number;
  collapsedRings: number;
  joinedClusters: number;
  joinedNodes: number;
  /** One entry per joined cluster: member count and the street names touching it. */
  joinedList: { size: number; streets: string[]; control: string }[];
  /** Turn restrictions: bans written (always / time-conditional), relations skipped (via way, exempt, other types), relations that matched no links. */
  turnBans: number;
  turnBansTimed: number;
  restrictionsSkipped: number;
  restrictionsUnresolved: number;
  /** Gates closer than `gateSignalWarnM` (default 60 m) to a signalized junction: a gate should sit mid-block, not inside a junction. */
  gatesNearSignal: { gate: number; distM: number; street: string }[];
  /** Observed signal timings (area config `signalObservations`) that matched no signalized junction or approach. */
  signalObservationsUnmatched: string[];
  /** Posted speed overrides that could not be applied to an unambiguous, nonoverlapping stretch of a way. */
  speedLimitOverridesUnmatched: string[];
  /** Stop exemptions (area config `stopExemptions`) that matched no stopped approach or named a junction tagged `stop=all`. */
  stopExemptionsUnmatched: string[];
  /** Freeway-edge stubs merged into one gate: direction, the stub gates (OSM node ids), the gate that remains and the largest distance from the centroid. */
  freewayGateMerges: { role: 'entry' | 'exit'; gates: number[]; into: number; spreadM: number }[];
  /** Parallel stub links between the same two nodes joined into one link (lanes added). */
  freewayStubLinksJoined: number;
  /** Ramps that cannot reach a mainline exit gate (on-ramps) or cannot be reached from a mainline entry gate (off-ramps), by node id and surface street. */
  freewayRampViolations: { kind: 'on' | 'off'; node: number; streets: string[] }[];
}

function parseSpeed(v: string | undefined): number | null {
  if (!v) return null;
  const m = /^\s*(\d+(?:\.\d+)?)\s*(mph|km\/h|kph)?\s*$/.exec(v);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === 'mph' ? n * PARAMS.mph : n * PARAMS.kph;
}

// Follow the source way in order. A gap from clipping or pruning, or a link merged with another way, cannot stand in for a surveyed block.
function speedLimitSection(way: OsmWay, links: Link[], from: number, to: number, joinedNode: (id: number) => number): Link[] {
  const onWay = links.filter((l) => l.ways.includes(way.id));
  const ends = new Set(onWay.flatMap((l) => [l.from, l.to]));
  const modeledNodes = way.nodes.map(joinedNode).filter((n) => ends.has(n));
  const order = modeledNodes.filter((n, i) => i === 0 || n !== modeledNodes[i - 1]);
  const a = order.indexOf(from);
  const b = order.indexOf(to);
  if (a < 0 || b < 0 || a === b || new Set(order).size !== order.length) return [];

  const section: Link[] = [];
  for (let i = Math.min(a, b); i < Math.max(a, b); i++) {
    const start = order[i], end = order[i + 1];
    const block = onWay.filter((l) => (l.from === start && l.to === end) || (l.from === end && l.to === start));
    if (!block.length || block.some((l) => l.ways.length !== 1) || new Set(block.map((l) => l.from)).size !== block.length) return [];
    section.push(...block);
  }
  return section;
}

const int = (v: string | undefined) => {
  const n = parseInt(v ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export function classify(tags: Record<string, string>): LinkClass | null {
  const hw = tags.highway;
  const cls = CLASS_MAP[hw];
  if (!cls) return null;
  if (hw === 'service' && PARAMS.skipServices.includes(tags.service)) return null;
  if (PARAMS.skipAccess.includes(tags.access) || PARAMS.skipAccess.includes(tags.motor_vehicle)) return null;
  if (tags.area === 'yes') return null;
  return cls;
}

/** Synthetic node ids for extent cuts start here (negative, below the roundabout centers, which are minus an OSM way id). */
const CUT_ID0 = -2e12;
/** A crossing closer than this to the inside node (m) is not split: that node is the gate. */
const CUT_MIN_M = 1;

/**
 * Model extent (area config `extent`). `has` says whether an OSM node is in it (polygon, network buffer around the study area, or listed);
 * `split` inserts a node where a way segment leaves the polygon, so the gate sits on the extent edge and not at the last junction inside.
 */
export function modelExtent(cfg: AreaConfig, nodes: Map<number, OsmNode>, ways: OsmWay[], proj: ReturnType<typeof makeProjection>, studyPoly: Pt[]) {
  const ext = cfg.extent;
  if (!ext) return null;
  const poly: Pt[] | null = ext.polygon?.length ? ext.polygon.map(([lon, lat]) => proj.fwd(lon, lat)) : null;
  const keep = new Set<number>(ext.include?.nodes ?? []);
  const incWays = new Set(ext.include?.ways ?? []);
  for (const w of ways) if (incWays.has(w.id)) for (const id of w.nodes) keep.add(id);
  const xy = (id: number) => { const n = nodes.get(id)!; return proj.fwd(n.lon, n.lat); };
  if (ext.bufferM && ext.bufferM > 0) {
    const adj = new Map<number, [number, number][]>();
    for (const w of ways) {
      if (!classify(w.tags)) continue;
      for (let i = 1; i < w.nodes.length; i++) {
        const [a, b] = [w.nodes[i - 1], w.nodes[i]];
        if (!nodes.has(a) || !nodes.has(b)) continue;
        const pa = xy(a), pb = xy(b);
        const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
        (adj.get(a) ?? adj.set(a, []).get(a)!).push([b, d]);
        (adj.get(b) ?? adj.set(b, []).get(b)!).push([a, d]);
      }
    }
    const dist = new Map<number, number>();
    const heap: [number, number][] = [];
    const push = (id: number, d: number) => {
      heap.push([d, id]);
      for (let i = heap.length - 1; i > 0; ) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ; ) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; }
      }
      return top;
    };
    for (const id of adj.keys()) {
      const p = xy(id);
      if (pointInPolygon(p, studyPoly) || distToRing(p, studyPoly) <= PARAMS.boundaryReachM) (dist.set(id, 0), push(id, 0));
    }
    while (heap.length) {
      const [d, id] = pop();
      if (d > (dist.get(id) ?? Infinity) || d > ext.bufferM) continue;
      keep.add(id);
      for (const [v, w] of adj.get(id) ?? []) if (d + w < (dist.get(v) ?? Infinity)) (dist.set(v, d + w), push(v, d + w));
    }
  }
  const inPoly = (id: number) => !!poly && pointInPolygon(xy(id), poly);
  const has = (n: OsmNode) => keep.has(n.id) || inPoly(n.id);
  const cuts = new Map<string, number>();
  const split = (ids: number[], inside: (n: OsmNode) => boolean): number[] => {
    if (!poly) return ids;
    let out: number[] | null = null;
    for (let i = 1; i < ids.length; i++) {
      const a = nodes.get(ids[i - 1]), b = nodes.get(ids[i]);
      let add: number | null = null;
      if (a && b && inside(a) !== inside(b)) {
        const [pin, pout, kin, kout] = inside(a) ? [a, b, ids[i - 1], ids[i]] : [b, a, ids[i], ids[i - 1]];
        if (inPoly(kin) && !keep.has(kin) && !keep.has(kout)) {
          const key = `${kin}>${kout}`;
          add = cuts.get(key) ?? null;
          if (add === null) {
            const P = proj.fwd(pin.lon, pin.lat), Q = proj.fwd(pout.lon, pout.lat);
            const t = firstCrossing(P, Q, poly);
            const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
            if (t !== null && t * len >= CUT_MIN_M) {
              const id = CUT_ID0 - cuts.size;
              const [lon, lat] = proj.inv(P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1]));
              nodes.set(id, { type: 'node', id, lon, lat });
              keep.add(id);
              cuts.set(key, id);
              add = id;
            }
          }
        }
      }
      if (add !== null) (out ??= ids.slice(0, i)).push(add, ids[i]);
      else if (out) out.push(ids[i]);
    }
    return out ?? ids;
  };
  return { has, split };
}

/** Smallest t in (0, 1] at which the segment P→Q crosses an edge of `poly`, or null. */
export function firstCrossing(P: Pt, Q: Pt, poly: Pt[]): number | null {
  let best: number | null = null;
  const r = [Q[0] - P[0], Q[1] - P[1]];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const A = poly[j], B = poly[i];
    const s = [B[0] - A[0], B[1] - A[1]];
    const den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-12) continue;
    const t = ((A[0] - P[0]) * s[1] - (A[1] - P[1]) * s[0]) / den;
    const u = ((A[0] - P[0]) * r[1] - (A[1] - P[1]) * r[0]) / den;
    if (t > 0 && t <= 1 && u >= 0 && u <= 1 && (best === null || t < best)) best = t;
  }
  return best;
}

export function buildNetwork(cfg: AreaConfig, osm: Overpass): { network: Network; stats: BuildStats } {
  const stats: BuildStats = {
    promotedSignals: 0,
    stopsIgnoredFar: 0,
    stopsUnattributed: 0,
    humpsAtJunction: 0,
    prunedLinks: 0,
    gateCandidates: 0,
    merged: 0,
    collapsedRings: 0,
    joinedClusters: 0,
    joinedNodes: 0,
    joinedList: [],
    turnBans: 0,
    turnBansTimed: 0,
    restrictionsSkipped: 0,
    restrictionsUnresolved: 0,
    gatesNearSignal: [],
    signalObservationsUnmatched: [],
    speedLimitOverridesUnmatched: [],
    stopExemptionsUnmatched: [],
    freewayGateMerges: [],
    freewayStubLinksJoined: 0,
    freewayRampViolations: [],
  };
  const [minLon, minLat, maxLon, maxLat] = cfg.bbox;
  const lon0 = (minLon + maxLon) / 2;
  const lat0 = (minLat + maxLat) / 2;
  const proj = makeProjection(lon0, lat0);

  const nodes = new Map<number, OsmNode>();
  const ways: OsmWay[] = [];
  // Ways in bicycle route relations (the extract may have none; attributes then come from way tags only).
  const routeWays = new Set<number>();
  const restrictions: OsmRelation[] = [];
  const retag = <T extends { type: string; id: number; tags?: Record<string, string> }>(e: T): T => {
    const o = cfg.osmTagOverrides?.[`${e.type}/${e.id}`];
    if (!o) return e;
    const tags = { ...e.tags };
    for (const [k, v] of Object.entries(o.tags)) {
      if (v === '') delete tags[k];
      else tags[k] = v;
    }
    return { ...e, tags };
  };
  for (const raw of osm.elements) {
    const e = retag(raw);
    if (e.type === 'node') {
      const prev = nodes.get(e.id);
      nodes.set(e.id, prev ? { ...e, tags: { ...prev.tags, ...e.tags } } : e);
    } else if (e.type === 'way') ways.push(e);
    else if (e.type === 'relation' && e.tags?.route === 'bicycle') {
      for (const m of e.members ?? []) if (m.type === 'way') routeWays.add(m.ref);
    } else if (e.type === 'relation' && e.tags?.type === 'restriction') restrictions.push(e);
  }
  const inBox = (n: OsmNode) => n.lat >= minLat && n.lat <= maxLat && n.lon >= minLon && n.lon <= maxLon;
  const studyPoly0: Pt[] = cfg.studyArea.map(([lon, lat]) => proj.fwd(lon, lat));
  const ext = modelExtent(cfg, nodes, ways, proj, studyPoly0);
  const inside = (n: OsmNode) => inBox(n) && (!ext || ext.has(n));
  const nodeXY = new Map<number, Pt>();
  const xyOf = (id: number): Pt => {
    let p = nodeXY.get(id);
    if (!p) {
      const n = nodes.get(id)!;
      p = proj.fwd(n.lon, n.lat);
      nodeXY.set(id, p);
    }
    return p;
  };
  const [bx0, by0] = proj.fwd(minLon, minLat);
  const [bx1, by1] = proj.fwd(maxLon, maxLat);
  const edgeDist = (p: Pt) => Math.min(p[0] - bx0, bx1 - p[0], p[1] - by0, by1 - p[1]);
  const studyPoly: Pt[] = cfg.studyArea.map(([lon, lat]) => proj.fwd(lon, lat));

  // Roundabout rings collapse to one traffic-circle node at the ring centroid. Ring ways are dropped and
  // every other way touching the ring is redirected to the center, so approaches end at the center.
  const isRing = (w: OsmWay) => w.tags.junction === 'roundabout' || w.tags.junction === 'circular';
  const alias = new Map<number, number>();
  const centers = new Set<number>();
  for (const w of ways) {
    if (!isRing(w) || !classify(w.tags)) continue;
    const ring = [...new Set(w.nodes)].filter((id) => nodes.has(id) && !alias.has(id));
    if (ring.length < 2) continue;
    const lat = ring.reduce((a, id) => a + nodes.get(id)!.lat, 0) / ring.length;
    const lon = ring.reduce((a, id) => a + nodes.get(id)!.lon, 0) / ring.length;
    const cid = -w.id;
    nodes.set(cid, { type: 'node', id: cid, lat, lon });
    centers.add(cid);
    for (const id of ring) alias.set(id, cid);
    stats.collapsedRings++;
  }
  const runs: Run[] = [];
  const gateCand = new Set<number>();
  for (let way of ways) {
    const cls = classify(way.tags);
    if (!cls) continue;
    if (alias.size) {
      if (isRing(way) && way.nodes.some((id) => alias.has(id))) continue;
      const mapped = way.nodes.map((id) => alias.get(id) ?? id).filter((id, i, a) => i === 0 || id !== a[i - 1]);
      if (mapped.length !== way.nodes.length || mapped.some((id, i) => id !== way.nodes[i])) way = { ...way, nodes: mapped };
    }
    if (ext) {
      const cut = ext.split(way.nodes, inside);
      if (cut !== way.nodes) way = { ...way, nodes: cut };
    }
    const ins = way.nodes.map((id) => {
      const n = nodes.get(id);
      return !!n && inside(n);
    });
    ins.forEach((isIn, i) => {
      if (isIn && ((i > 0 && !ins[i - 1]) || (i < ins.length - 1 && !ins[i + 1]))) gateCand.add(way.nodes[i]);
    });
    const t = way.tags;
    let fwd = true;
    let bwd = true;
    const ow = t.oneway;
    if (ow === 'yes' || ow === 'true' || ow === '1') bwd = false;
    else if (ow === '-1' || ow === 'reverse') fwd = false;
    else if (ow === undefined && (t.highway === 'motorway' || t.highway === 'motorway_link' || t.junction === 'roundabout')) bwd = false;
    const oneDir = !(fwd && bwd);
    const lanes = (dir: 'forward' | 'backward') => {
      const specific = int(t[`lanes:${dir}`]);
      if (specific) return specific;
      const l = int(t.lanes);
      if (l) return oneDir ? l : Math.max(1, Math.floor(l / 2));
      return DEFAULT_LANES[cls];
    };
    const fallbackMph = t.highway === 'motorway_link' ? PARAMS.rampSpeedMph : DEFAULT_SPEED_MPH[cls];
    const speed = (dir: 'forward' | 'backward') =>
      parseSpeed(t[`maxspeed:${dir}`]) ?? parseSpeed(t.maxspeed) ?? fallbackMph * PARAMS.mph;

    let cur: number[] = [];
    const bike = bikeTags(t, fwd, bwd);
    const flush = () => {
      if (cur.length >= 2) {
        const xy = cur.map(xyOf);
        runs.push({
          way,
          cls,
          nodes: cur,
          xy,
          cum: cumulative(xy),
          fwd,
          bwd,
          lanesF: lanes('forward'),
          lanesB: lanes('backward'),
          speedF: speed('forward'),
          speedB: speed('backward'),
          name: t.name ?? t.ref ?? '',
          bikeF: bike.laneF,
          bikeB: bike.laneB,
          bikeRoute: bike.route || routeWays.has(way.id),
          sidewalk: hasSidewalk(t, cls),
        });
      }
      cur = [];
    };
    way.nodes.forEach((id, i) => {
      if (ins[i]) {
        cur.push(id);
      } else flush();
    });
    flush();
  }

  const occ = new Map<number, { run: Run; idx: number }[]>();
  const count = new Map<number, number>();
  const graph = new Set<number>();
  for (const run of runs) {
    run.nodes.forEach((id, idx) => {
      if (!occ.has(id)) occ.set(id, []);
      occ.get(id)!.push({ run, idx });
      count.set(id, (count.get(id) ?? 0) + 1);
    });
    graph.add(run.nodes[0]);
    graph.add(run.nodes.at(-1)!);
  }
  for (const [id, c] of count) if (c >= 2) graph.add(id);

  for (const id of gateCand) if (occ.has(id)) graph.add(id);

  for (const run of runs) {
    let last = 0;
    for (let i = 1; i < run.nodes.length; i++) {
      if (!graph.has(run.nodes[i])) continue;
      if (run.nodes[i] === run.nodes[last] && i - last >= 2) graph.add(run.nodes[last + Math.floor((i - last) / 2)]);
      last = i;
    }
  }

  const graphDistances = (id: number) => {
    const out: { run: Run; idx: number; prev: { idx: number; d: number } | null; next: { idx: number; d: number } | null }[] = [];
    for (const { run, idx } of occ.get(id) ?? []) {
      let prev: { idx: number; d: number } | null = null;
      let next: { idx: number; d: number } | null = null;
      for (let i = idx; i >= 0; i--) {
        if (graph.has(run.nodes[i])) {
          prev = { idx: i, d: run.cum[idx] - run.cum[i] };
          break;
        }
      }
      for (let i = idx; i < run.nodes.length; i++) {
        if (graph.has(run.nodes[i])) {
          next = { idx: i, d: run.cum[i] - run.cum[idx] };
          break;
        }
      }
      out.push({ run, idx, prev, next });
    }
    return out;
  };
  const nearestGraph = (id: number): { node: number; d: number } | null => {
    let best: { node: number; d: number } | null = null;
    for (const o of graphDistances(id)) {
      for (const c of [o.prev, o.next]) {
        if (c && (!best || c.d < best.d)) best = { node: o.run.nodes[c.idx], d: c.d };
      }
    }
    return best;
  };

  const tagged = (pred: (t: Record<string, string>) => boolean) =>
    [...nodes.values()].filter((n) => n.tags && occ.has(n.id) && pred(n.tags));
  const signalNodes = tagged((t) => t.highway === 'traffic_signals');
  const miniNodes = tagged((t) => t.highway === 'mini_roundabout');
  for (const n of [...signalNodes, ...miniNodes]) {
    if (graph.has(n.id)) continue;
    const near = nearestGraph(n.id);
    if (!near || near.d > PARAMS.signalReachM) {
      graph.add(n.id);
      if (n.tags!.highway === 'traffic_signals') stats.promotedSignals++;
    }
  }

  const signal = new Set<number>();
  const circle = new Set<number>();
  const allWay = new Set<number>();
  for (const n of signalNodes) {
    const near = graph.has(n.id) ? { node: n.id, d: 0 } : nearestGraph(n.id);
    if (near && near.d <= PARAMS.signalReachM) signal.add(near.node);
  }
  for (const n of miniNodes) {
    const near = graph.has(n.id) ? { node: n.id, d: 0 } : nearestGraph(n.id);
    if (near && near.d <= PARAMS.signalReachM) circle.add(near.node);
  }

  // A one-way chain whose ways carry no lane count but whose last way lists its lanes in `turn:lanes` (one entry per lane, [OSMTurnLanes])
  // has that many lanes. Applied to the finished links so chain merging, and with it every link id, is unchanged.
  const wayTags = new Map(ways.map((w) => [w.id, w.tags ?? {}] as const));
  const turnLaneCount = (l: { ways: number[]; lanes: number }): number | null => {
    const ts = l.ways.map((w) => wayTags.get(w) ?? {});
    if (!ts.length || ts.some((t) => !['yes', 'true', '1'].includes(t.oneway ?? '') || t.lanes || t['lanes:forward'] || t['lanes:backward'])) return null;
    const spec = ts[ts.length - 1]['turn:lanes'];
    return spec ? Math.max(l.lanes, spec.split('|').length) : null;
  };
  const segsByRun = new Map<Run, Segment[]>();
  const links: Link[] = [];
  // `turn:lanes` lists the lanes of a way from left to right and applies at the way's end in the direction of travel.
  // A run end cut by the bounding box or the extent is not the way's end, so the lanes do not apply there.
  const wayEnds = new Map(ways.map((w) => [w.id, [alias.get(w.nodes[0]) ?? w.nodes[0], alias.get(w.nodes.at(-1)!) ?? w.nodes.at(-1)!]] as const));
  const endsAtWayEnd = (run: Run, a: number, b: number, forward: boolean) =>
    forward ? b === run.nodes.length - 1 && run.nodes[b] === wayEnds.get(run.way.id)![1] : a === 0 && run.nodes[a] === wayEnds.get(run.way.id)![0];
  const leftLaneCount = (t: Record<string, string>, forward: boolean, twoWay: boolean): number => {
    const spec = t[`turn:lanes:${forward ? 'forward' : 'backward'}`] ?? (twoWay ? undefined : t['turn:lanes']);
    return spec ? spec.split('|').filter((x) => x.split(';').every((k) => /^((sharp_|slight_)?left|reverse)$/.test(k.trim()))).length : 0;
  };
  const mkLink = (run: Run, a: number, b: number, forward: boolean): Link => {
    const idxs: number[] = [];
    for (let i = a; i <= b; i++) idxs.push(i);
    if (!forward) idxs.reverse();
    return {
      osmWayId: run.way.id,
      ways: [run.way.id],
      from: run.nodes[forward ? a : b],
      to: run.nodes[forward ? b : a],
      rev: null,
      name: run.name,
      cls: run.cls,
      lanes: forward ? run.lanesF : run.lanesB,
      speed: forward ? run.speedF : run.speedB,
      geometry: idxs.map((i) => run.xy[i]),
      stopAtEnd: false,
      humps: [],
      bikeLane: forward ? run.bikeF : run.bikeB,
      bikeRoute: run.bikeRoute,
      sidewalk: run.sidewalk,
      crossings: [],
      leftLanes: endsAtWayEnd(run, a, b, forward) ? leftLaneCount(run.way.tags, forward, run.fwd && run.bwd) : 0,
      alive: true,
    };
  };
  for (const run of runs) {
    const segs: Segment[] = [];
    let a = 0;
    for (let i = 1; i < run.nodes.length; i++) {
      if (!graph.has(run.nodes[i])) continue;
      const seg: Segment = { run, a, b: i };
      a = i;
      if (run.cum[seg.b] - run.cum[seg.a] < PARAMS.minLinkM) continue;
      if (run.fwd) {
        seg.fwdLink = mkLink(run, seg.a, seg.b, true);
        links.push(seg.fwdLink);
      }
      if (run.bwd) {
        seg.bwdLink = mkLink(run, seg.a, seg.b, false);
        links.push(seg.bwdLink);
      }
      if (seg.fwdLink && seg.bwdLink) {
        seg.fwdLink.rev = seg.bwdLink;
        seg.bwdLink.rev = seg.fwdLink;
      }
      segs.push(seg);
    }
    segsByRun.set(run, segs);
  }
  const segAt = (run: Run, idx: number, strict: boolean) =>
    segsByRun.get(run)!.find((s) => (strict ? s.a < idx && idx < s.b : s.a <= idx && idx <= s.b));

  for (const n of tagged((t) => PARAMS.humpTags.includes(t.traffic_calming))) {
    for (const { run, idx } of occ.get(n.id)!) {
      if (graph.has(n.id)) {
        stats.humpsAtJunction++;
        continue;
      }
      const seg = segAt(run, idx, true);
      if (!seg) continue;
      const d = run.cum[idx] - run.cum[seg.a];
      const len = run.cum[seg.b] - run.cum[seg.a];
      seg.fwdLink?.humps.push(round1(d));
      seg.bwdLink?.humps.push(round1(len - d));
    }
  }

  // Marked crosswalks: at or near a junction they mark the junction, farther along they are mid-block crossings.
  const marked = new Set<number>();
  for (const n of tagged((t) => isMarkedCrossing(t))) {
    if (graph.has(n.id)) {
      marked.add(n.id);
      continue;
    }
    for (const { run, idx } of occ.get(n.id)!) {
      const seg = segAt(run, idx, true);
      if (!seg) continue;
      const d = run.cum[idx] - run.cum[seg.a];
      const len = run.cum[seg.b] - run.cum[seg.a];
      if (Math.min(d, len - d) <= PARAMS.crossingAtJunctionM) {
        marked.add(run.nodes[d <= len - d ? seg.a : seg.b]);
        continue;
      }
      seg.fwdLink?.crossings.push(round1(d));
      seg.bwdLink?.crossings.push(round1(len - d));
    }
  }

  const stopTargets = new Set<number>();
  const approach = (l: Link | undefined) => {
    if (!l) return;
    l.stopAtEnd = true;
    stopTargets.add(l.to);
  };
  for (const n of tagged((t) => t.highway === 'stop')) {
    const dirTag = n.tags!.direction;
    const all = n.tags!.stop === 'all';
    const before = stopTargets.size;
    const hits: number[] = [];
    const doFwd = (seg: Segment | undefined) => {
      approach(seg?.fwdLink);
      if (seg?.fwdLink) hits.push(seg.fwdLink.to);
    };
    const doBwd = (seg: Segment | undefined) => {
      approach(seg?.bwdLink);
      if (seg?.bwdLink) hits.push(seg.bwdLink.to);
    };
    if (graph.has(n.id)) {
      const occs = occ.get(n.id)!;
      // Where several ways share the node, a one-way sign belongs to the way that ends there (the minor street of a T), not to the streets running through.
      const restrict = new Set(occs.map((o) => o.run.way.id)).size > 1 && occs.some((o) => (dirTag === 'forward' ? o.idx === o.run.nodes.length - 1 : o.idx === 0));
      for (const { run, idx } of occs) {
        const segs = segsByRun.get(run)!;
        const prevSeg = segs.find((s) => s.b === idx);
        const nextSeg = segs.find((s) => s.a === idx);
        const isEnd = idx === 0 || idx === run.nodes.length - 1;
        const anyEnd = occs.some((o) => o.idx === 0 || o.idx === o.run.nodes.length - 1);
        if (dirTag === 'forward') {
          if (!restrict || idx === run.nodes.length - 1) doFwd(prevSeg);
        } else if (dirTag === 'backward') {
          if (!restrict || idx === 0) doBwd(nextSeg);
        } else if (dirTag === 'both' || isEnd || !anyEnd) {
          doFwd(prevSeg);
          doBwd(nextSeg);
        }
      }
    } else {
      for (const o of graphDistances(n.id)) {
        if (!o.prev || !o.next) continue;
        const seg = segAt(o.run, o.idx, true);
        if (!seg) continue;
        const nearest = Math.min(o.prev.d, o.next.d);
        if (nearest > PARAMS.stopReachM) {
          stats.stopsIgnoredFar++;
          continue;
        }
        if (dirTag === 'forward') doFwd(seg);
        else if (dirTag === 'backward') doBwd(seg);
        else if (dirTag === 'both') {
          doFwd(seg);
          doBwd(seg);
        } else if (seg.fwdLink && seg.bwdLink) {
          if (o.next.d <= o.prev.d) doFwd(seg);
          else doBwd(seg);
        } else doFwd(seg.fwdLink ? seg : undefined), doBwd(seg.bwdLink ? seg : undefined);
      }
    }
    if (hits.length === 0 && stopTargets.size === before) stats.stopsUnattributed++;
    if (all) for (const h of hits) allWay.add(h);
  }
  for (const x of cfg.stopExemptions ?? []) {
    const link = (occ.get(x.node) ?? [])
      .filter((o) => o.run.way.id === x.way)
      .map((o) => {
        const segs = segsByRun.get(o.run) ?? [];
        return x.direction === 'forward' ? segs.find((s) => s.b === o.idx)?.fwdLink : segs.find((s) => s.a === o.idx)?.bwdLink;
      })
      .find((l) => l?.to === x.node && l.stopAtEnd);
    if (!link || allWay.has(x.node)) stats.stopExemptionsUnmatched.push(`node/${x.node} way/${x.way} ${x.direction}`);
    else link.stopAtEnd = false;
  }

  // Junction joining: graph nodes that form one real intersection (dual carriageways, offset signal tags, offset T
  // junctions, ramp terminals) become one node at the cluster centroid. Members must be joined by a short non-freeway
  // link and share a street name (or both be signals). Clusters whose internal links are not strongly connected are
  // skipped, so the merged node never allows a movement the members did not allow.
  const joinRemap = new Map<number, number>();
  const joinR = cfg.junctionJoinRadius ?? PARAMS.junctionJoinRadiusM;
  const sigR = joinR > 0 ? Math.max(joinR, cfg.signalJoinRadius ?? PARAMS.signalJoinRadiusM) : 0;
  if (joinR > 0) {
    const liveLinks = links.filter((l) => l.alive);
    const touch = new Map<number, Link[]>();
    for (const l of liveLinks) {
      for (const id of [l.from, l.to]) {
        if (!touch.has(id)) touch.set(id, []);
        touch.get(id)!.push(l);
      }
    }
    const eligible = (id: number) =>
      !gateCand.has(id) &&
      !circle.has(id) &&
      edgeDist(xyOf(id)) > 2 &&
      (touch.get(id) ?? []).some((l) => l.cls !== 'motorway');
    const otherNames = (id: number, other: number) =>
      new Set(
        (touch.get(id) ?? [])
          .filter((l) => !((l.from === id && l.to === other) || (l.from === other && l.to === id)))
          .map((l) => l.name)
          .filter((n) => n),
      );
    const d2 = (a: number, b: number) => Math.hypot(xyOf(a)[0] - xyOf(b)[0], xyOf(a)[1] - xyOf(b)[1]);
    // Staggered T-junctions: the same cross street meets an undivided street at two offset points. The two junctions are one intersection
    // when the side legs carry the same name, leave on opposite sides of the through street, and the junction points are within
    // `staggeredJoinRadius` along it, whatever the control. Narrower than the general radius, so it is keyed on the cross street's name.
    const stagR = cfg.staggeredJoinRadius ?? PARAMS.staggeredJoinRadiusM;
    const staggered = (l: Link): boolean => {
      if (stagR <= 0 || l.cls === 'motorway' || l.from === l.to || polylineLength(l.geometry) > stagR || d2(l.from, l.to) > stagR) return false;
      const dv: Pt = [xyOf(l.to)[0] - xyOf(l.from)[0], xyOf(l.to)[1] - xyOf(l.from)[1]];
      const dl = Math.hypot(dv[0], dv[1]) || 1;
      const sideOf = (e: number): { name: string; side: number }[] | null => {
        const legs = new Map<number, { name: string; side: number }>();
        for (const k of touch.get(e) ?? []) {
          const o = k.from === e ? k.to : k.from;
          if (o === l.from || o === l.to) continue;
          if (k.cls === 'motorway') return null;
          const g = k.geometry;
          const [a, b] = k.from === e ? [g[0], g[1]] : [g[g.length - 1], g[g.length - 2]];
          const v: Pt = [b[0] - a[0], b[1] - a[1]];
          const vl = Math.hypot(v[0], v[1]) || 1;
          const cosT = (v[0] * dv[0] + v[1] * dv[1]) / (vl * dl);
          if (Math.abs(cosT) > 0.85) continue; // the through street continuing
          legs.set(o, { name: k.name, side: Math.sign(dv[0] * v[1] - dv[1] * v[0]) });
        }
        return legs.size === 1 ? [...legs.values()] : null;
      };
      const a = sideOf(l.from);
      const b = sideOf(l.to);
      return !!a && !!b && !!a[0].name && a[0].name === b[0].name && a[0].side !== 0 && a[0].side === -b[0].side;
    };
    const cands = liveLinks
      .filter((l) => {
        const r = signal.has(l.from) && signal.has(l.to) ? sigR : joinR;
        return l.cls !== 'motorway' && l.from !== l.to && ((polylineLength(l.geometry) <= r && d2(l.from, l.to) <= r) || staggered(l));
      })
      .filter((l) => eligible(l.from) && eligible(l.to))
      .filter((l) => {
        if (signal.has(l.from) && signal.has(l.to)) return true;
        const a = otherNames(l.from, l.to);
        return [...otherNames(l.to, l.from)].some((n) => a.has(n));
      })
      .sort((a, b) => polylineLength(a.geometry) - polylineLength(b.geometry));
    const parent = new Map<number, number>();
    const members = new Map<number, number[]>();
    const find = (x: number): number => {
      if (!parent.has(x)) (parent.set(x, x), members.set(x, [x]));
      let r = x;
      while (parent.get(r) !== r) r = parent.get(r)!;
      parent.set(x, r);
      return r;
    };
    const centroidOf = (ids: number[]): Pt => [
      ids.reduce((s, id) => s + xyOf(id)[0], 0) / ids.length,
      ids.reduce((s, id) => s + xyOf(id)[1], 0) / ids.length,
    ];
    for (const l of cands) {
      const ra = find(l.from);
      const rb = find(l.to);
      if (ra === rb) continue;
      const all = [...members.get(ra)!, ...members.get(rb)!];
      const c = centroidOf(all);
      const lim = all.filter((id) => signal.has(id)).length >= 2 ? sigR : joinR;
      if (all.some((id) => Math.hypot(xyOf(id)[0] - c[0], xyOf(id)[1] - c[1]) > lim)) continue;
      parent.set(rb, ra);
      members.set(ra, all);
      members.delete(rb);
    }
    const remap = joinRemap;
    // Only strongly connected parts of a candidate cluster are joined (a one-way stub stays a separate node).
    const sccs: number[][] = [];
    for (const all of members.values()) {
      if (all.length < 2) continue;
      const inner = liveLinks.filter((l) => all.includes(l.from) && all.includes(l.to));
      const reach = (s0: number, fwd: boolean) => {
        const seen = new Set([s0]);
        const st = [s0];
        while (st.length) {
          const u = st.pop()!;
          for (const l of inner) {
            const [p, q] = fwd ? [l.from, l.to] : [l.to, l.from];
            if (p === u && !seen.has(q)) (seen.add(q), st.push(q));
          }
        }
        return seen;
      };
      const done = new Set<number>();
      for (const v of all) {
        if (done.has(v)) continue;
        const f = reach(v, true);
        const b = reach(v, false);
        const comp = all.filter((x) => f.has(x) && b.has(x));
        comp.forEach((x) => done.add(x));
        if (comp.length >= 2) sccs.push(comp);
      }
    }
    for (const ids of sccs) {
      const set = new Set(ids);
      const internal = liveLinks.filter((l) => set.has(l.from) && set.has(l.to));
      if (internal.some((l) => l.cls === 'motorway')) continue;
      const c = centroidOf(ids);
      const rep = ids.reduce((b, id) => (Math.hypot(xyOf(id)[0] - c[0], xyOf(id)[1] - c[1]) < Math.hypot(xyOf(b)[0] - c[0], xyOf(b)[1] - c[1]) ? id : b));
      const extIn = liveLinks.filter((l) => set.has(l.to) && !set.has(l.from));
      const covered = extIn.length > 0 && extIn.every((l) => l.stopAtEnd || allWay.has(l.to));
      const isSignal = ids.some((id) => signal.has(id));
      const stopsAll = !isSignal && covered && ids.some((id) => allWay.has(id) || stopTargets.has(id));
      const streets = [...new Set((touch.get(rep) ?? []).concat(...ids.map((id) => touch.get(id) ?? [])).map((l) => l.name).filter((n) => n))].sort();
      const wasMarked = ids.some((id) => marked.has(id));
      for (const id of ids) {
        marked.delete(id);
        signal.delete(id);
        allWay.delete(id);
        stopTargets.delete(id);
        gateCand.delete(id);
        graph.delete(id);
        remap.set(id, rep);
      }
      graph.add(rep);
      if (wasMarked) marked.add(rep);
      if (isSignal) signal.add(rep);
      if (stopsAll) (allWay.add(rep), stopTargets.add(rep));
      else if (extIn.some((l) => l.stopAtEnd)) stopTargets.add(rep);
      nodeXY.set(rep, c);
      stats.joinedClusters++;
      stats.joinedNodes += ids.length;
      stats.joinedList.push({ size: ids.length, streets, control: isSignal ? 'signal' : stopsAll ? 'all_way_stop' : 'other' });
    }
    for (const l of liveLinks) {
      const nf = remap.get(l.from);
      const nt = remap.get(l.to);
      if (nf === undefined && nt === undefined) continue;
      if (nf !== undefined && nt !== undefined && nf === nt) {
        l.alive = false;
        continue;
      }
      const before = polylineLength(l.geometry);
      if (nf !== undefined) {
        l.fromPt = l.geometry[0];
        l.from = nf;
        l.geometry = [nodeXY.get(nf)!, ...l.geometry.slice(1)];
        const shift = polylineLength(l.geometry) - before;
        l.humps = l.humps.map((h) => round1(Math.max(0.1, h + shift)));
        l.crossings = l.crossings.map((h) => round1(Math.max(0.1, h + shift)));
      }
      if (nt !== undefined) {
        l.toPt = l.geometry[l.geometry.length - 1];
        l.to = nt;
        l.geometry = [...l.geometry.slice(0, -1), nodeXY.get(nt)!];
      }
      const len = polylineLength(l.geometry);
      l.humps = l.humps.filter((h) => h < len - 0.1);
      l.crossings = l.crossings.filter((h) => h < len - 0.1);
    }
  }

  const special = new Set<number>([...signal, ...circle, ...stopTargets, ...allWay, ...gateCand]);
  for (const c of centers) if (graph.has(c)) circle.add(c);
  for (const c of circle) special.add(c);

  const sig = (l: Link) => `${l.cls}|${l.name}|${l.lanes}|${l.speed.toFixed(2)}`;
  // Live links leaving and entering each node, in the order of `links`.
  const outOf = new Map<number, Link[]>();
  const inTo = new Map<number, Link[]>();
  const attach = (l: Link) => {
    (outOf.get(l.from) ?? outOf.set(l.from, []).get(l.from)!).push(l);
    (inTo.get(l.to) ?? inTo.set(l.to, []).get(l.to)!).push(l);
  };
  const detach = (l: Link) => {
    const o = outOf.get(l.from)!, i = inTo.get(l.to)!;
    o.splice(o.indexOf(l), 1);
    i.splice(i.indexOf(l), 1);
  };
  for (const l of links) if (l.alive) attach(l);
  // Merging keeps the topology (and so every id) unchanged: attributes of the merged link are length-weighted.
  const join = (a: Link, b: Link): Link => {
    const la = polylineLength(a.geometry);
    const lb = polylineLength(b.geometry);
    return {
      ...a,
      ways: [...new Set([...a.ways, ...b.ways])],
      leftLanes: b.leftLanes,
      to: b.to,
      toPt: b.toPt,
      stopAtEnd: b.stopAtEnd,
      geometry: [...a.geometry, ...b.geometry.slice(1)],
      humps: [...a.humps, ...b.humps.map((h) => round1(h + la))],
      bikeLane: (a.bikeLane ? la : 0) + (b.bikeLane ? lb : 0) > (la + lb) / 2,
      bikeRoute: (a.bikeRoute ? la : 0) + (b.bikeRoute ? lb : 0) > (la + lb) / 2,
      sidewalk: (a.sidewalk ? la : 0) + (b.sidewalk ? lb : 0) >= (la + lb) / 2,
      crossings: [...a.crossings, ...(marked.has(a.to) ? [round1(la)] : []), ...b.crossings.map((h) => round1(h + la))],
      rev: null,
      alive: true,
    };
  };
  // Always merges at the first node of `graph` that can merge, as a rescan from the start after every merge would. A merge changes only
  // which links touch its two outer nodes, so only they are queued again.
  const rank = new Map<number, number>();
  const scan = [...graph];
  scan.forEach((id, k) => rank.set(id, k));
  const queue = new MinHeap();
  const requeue = (id: number) => { const k = rank.get(id); if (k !== undefined) queue.push(k, k); };
  scan.forEach((_, k) => queue.push(k, k));
  const mergeAt = (id: number): boolean => {
    if (special.has(id)) return false;
    const ins = inTo.get(id) ?? [];
    const outs = outOf.get(id) ?? [];
    if (ins.length === 1 && outs.length === 1) {
      const [a] = ins;
      const [b] = outs;
      if (a.rev || b.rev || a === b || a.from === b.to || sig(a) !== sig(b)) return false;
      const m = join(a, b);
      a.alive = b.alive = false;
      detach(a); detach(b);
      links.push(m);
      attach(m);
      stats.merged++;
      requeue(a.from); requeue(b.to);
      return true;
    }
    if (ins.length === 2 && outs.length === 2 && ins.every((l) => l.rev) && outs.every((l) => l.rev)) {
      const a = ins[0];
      const b = outs.find((l) => l !== a.rev)!;
      const bRev = b.rev!;
      const aRev = a.rev!;
      if (!b || bRev === a || a.from === b.to || sig(a) !== sig(b) || sig(aRev) !== sig(bRev)) return false;
      const m = join(a, b);
      const mr = join(bRev, aRev);
      m.rev = mr;
      mr.rev = m;
      a.alive = b.alive = aRev.alive = bRev.alive = false;
      for (const l of [a, b, aRev, bRev]) detach(l);
      links.push(m, mr);
      attach(m); attach(mr);
      stats.merged++;
      requeue(a.from); requeue(b.to);
      return true;
    }
    return false;
  };
  while (queue.size) mergeAt(scan[queue.pop()[1]]);
  const live = links.filter((l) => l.alive);

  const degOf = () => {
    const m = new Map<number, Set<number>>();
    for (const l of live.filter((x) => x.alive)) {
      for (const [p, q] of [[l.from, l.to], [l.to, l.from]]) {
        if (!m.has(p)) m.set(p, new Set());
        m.get(p)!.add(q);
      }
    }
    return m;
  };
  let deg = degOf();
  const gates = new Set<number>();
  for (const id of deg.keys()) {
    if (gateCand.has(id)) gates.add(id);
    else if (deg.get(id)!.size === 1 && edgeDist(xyOf(id)) <= PARAMS.gateEdgeM) gates.add(id);
  }
  stats.gateCandidates = gates.size;

  // Freeway-edge stubs. The model boundary can cut one freeway carriageway into several stubs a few meters apart (a carriageway that
  // forks or merges just outside the box), each with its own gate. Trips to (from) one stub could then reach only the ramps on that
  // stub's branch. Mainline gates of one direction (all links freeway class, same flow direction, stub ends within `freewayGateMergeM`
  // of each other along single linkage) are merged into one gate at their centroid, and parallel stub links between the same two
  // nodes become one link with the lanes added. A fork node that is a gate only because its other branch was clipped is no longer one.
  const mergeR = cfg.freewayGateMergeM ?? PARAMS.freewayGateMergeM;
  if (mergeR > 0) {
    const touchM = new Map<number, Link[]>();
    for (const l of live) for (const id of [l.from, l.to]) (touchM.get(id) ?? touchM.set(id, []).get(id)!).push(l);
    const fwGates = [...gates].filter((id) => (touchM.get(id) ?? []).length > 0 && touchM.get(id)!.every((l) => l.cls === 'motorway'));
    const roleOf = (id: number) => {
      const t = touchM.get(id)!;
      const hasIn = t.some((l) => l.to === id);
      const hasOut = t.some((l) => l.from === id);
      return hasIn && hasOut ? 'through' : hasOut ? 'entry' : 'exit';
    };
    const dirOf = (id: number): Pt => {
      const t = touchM.get(id)!.reduce((b, l) => (l.lanes > b.lanes ? l : b));
      const g = t.geometry;
      const [a, b] = t.from === id ? [g[0], g[1]] : [g[g.length - 2], g[g.length - 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    };
    const dist = (a: number, b: number) => Math.hypot(xyOf(a)[0] - xyOf(b)[0], xyOf(a)[1] - xyOf(b)[1]);
    const par = new Map<number, number>(fwGates.map((id) => [id, id]));
    const find = (x: number): number => (par.get(x) === x ? x : (par.set(x, find(par.get(x)!)), par.get(x)!));
    for (let i = 0; i < fwGates.length; i++) {
      for (let j = i + 1; j < fwGates.length; j++) {
        const a = fwGates[i];
        const b = fwGates[j];
        const ra = roleOf(a);
        const rb = roleOf(b);
        let ok = false;
        if (ra === rb && ra !== 'through') {
          const da = dirOf(a);
          const db = dirOf(b);
          ok = dist(a, b) <= mergeR && da[0] * db[0] + da[1] * db[1] >= 0.7;
        } else if (ra !== rb && (ra === 'through' || rb === 'through')) {
          const [t, s] = ra === 'through' ? [a, b] : [b, a];
          ok = live.some((l) => (roleOf(s) === 'exit' ? l.from === t && l.to === s : l.from === s && l.to === t) && polylineLength(l.geometry) <= mergeR);
        }
        if (ok) par.set(find(a), find(b));
      }
    }
    const groups = new Map<number, number[]>();
    for (const id of fwGates) (groups.get(find(id)) ?? groups.set(find(id), []).get(find(id))!).push(id);
    const remapG = new Map<number, number>();
    for (const members of groups.values()) {
      if (members.length < 2) continue;
      const stubs = members.filter((id) => roleOf(id) !== 'through');
      for (const id of members.filter((m) => roleOf(m) === 'through')) (gates.delete(id), gateCand.delete(id));
      if (stubs.length < 2) continue;
      const c: Pt = [stubs.reduce((a, id) => a + xyOf(id)[0], 0) / stubs.length, stubs.reduce((a, id) => a + xyOf(id)[1], 0) / stubs.length];
      const rep = stubs.reduce((b, id) => (Math.hypot(xyOf(id)[0] - c[0], xyOf(id)[1] - c[1]) < Math.hypot(xyOf(b)[0] - c[0], xyOf(b)[1] - c[1]) ? id : b));
      const spread = Math.max(...stubs.map((id) => Math.hypot(xyOf(id)[0] - c[0], xyOf(id)[1] - c[1])));
      nodeXY.set(rep, c);
      for (const id of stubs) {
        remapG.set(id, rep);
        if (id !== rep) (gates.delete(id), gateCand.delete(id));
      }
      gates.add(rep);
      gateCand.add(rep);
      stats.freewayGateMerges.push({ role: roleOf(stubs[0]) as 'entry' | 'exit', gates: stubs, into: rep, spreadM: Math.round(spread) });
    }
    if (remapG.size) {
      const touched = new Set<Link>();
      for (const l of live) {
        const nf = remapG.get(l.from);
        const nt = remapG.get(l.to);
        if (nf !== undefined) {
          l.from = nf;
          l.geometry = [nodeXY.get(nf)!, ...l.geometry.slice(1)];
          touched.add(l);
        }
        if (nt !== undefined) {
          l.to = nt;
          l.geometry = [...l.geometry.slice(0, -1), nodeXY.get(nt)!];
          touched.add(l);
        }
      }
      const byEnds = new Map<string, Link[]>();
      for (const l of touched) (byEnds.get(`${l.from}>${l.to}`) ?? byEnds.set(`${l.from}>${l.to}`, []).get(`${l.from}>${l.to}`)!).push(l);
      for (const ls of byEnds.values()) {
        if (ls.length < 2) continue;
        const [keepL, ...rest] = ls.sort((a, b) => polylineLength(b.geometry) - polylineLength(a.geometry));
        for (const o of rest) {
          keepL.lanes += o.lanes;
          keepL.ways = [...new Set([...keepL.ways, ...o.ways])];
          o.alive = false;
        }
        stats.freewayStubLinksJoined += rest.length;
      }
      deg = degOf();
    }
  }

  const ids = [...deg.keys()];
  const idx = new Map(ids.map((id, i) => [id, i]));
  const adjF: number[][] = ids.map(() => []);
  const adjB: number[][] = ids.map(() => []);
  for (const l of live.filter((x) => x.alive)) {
    adjF[idx.get(l.from)!].push(idx.get(l.to)!);
    adjB[idx.get(l.to)!].push(idx.get(l.from)!);
  }
  const order: number[] = [];
  const seen = new Uint8Array(ids.length);
  for (let s = 0; s < ids.length; s++) {
    if (seen[s]) continue;
    const stack: [number, number][] = [[s, 0]];
    seen[s] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const nb = adjF[top[0]];
      if (top[1] < nb.length) {
        const v = nb[top[1]++];
        if (!seen[v]) {
          seen[v] = 1;
          stack.push([v, 0]);
        }
      } else {
        order.push(top[0]);
        stack.pop();
      }
    }
  }
  const comp = new Int32Array(ids.length).fill(-1);
  let nc = 0;
  for (let k = order.length - 1; k >= 0; k--) {
    const s = order[k];
    if (comp[s] >= 0) continue;
    const stack = [s];
    comp[s] = nc;
    while (stack.length) {
      const u = stack.pop()!;
      for (const v of adjB[u]) if (comp[v] < 0) (comp[v] = nc), stack.push(v);
    }
    nc++;
  }
  const sizes = new Array(nc).fill(0);
  comp.forEach((c) => sizes[c]++);
  const main = sizes.indexOf(Math.max(...sizes));
  const keep = new Uint8Array(ids.length);
  comp.forEach((c, i) => {
    if (c === main) keep[i] = 1;
  });
  const reach = (adj: number[][], starts: number[], allowed: (i: number) => boolean) => {
    const vis = new Uint8Array(ids.length);
    const st = [...starts];
    st.forEach((s) => (vis[s] = 1));
    while (st.length) {
      const u = st.pop()!;
      for (const v of adj[u]) if (!vis[v] && allowed(v)) (vis[v] = 1), st.push(v);
    }
    return vis;
  };
  const mainNodes = ids.map((_, i) => i).filter((i) => keep[i]);
  const F = reach(adjF, mainNodes, () => true);
  const B = reach(adjB, mainNodes, () => true);
  const outGates = ids.map((id, i) => i).filter((i) => F[i] && !keep[i] && gates.has(ids[i]));
  const inGates = ids.map((id, i) => i).filter((i) => B[i] && !keep[i] && gates.has(ids[i]));
  const kOut = reach(adjB, outGates, (i) => !!F[i] && !keep[i]);
  const kIn = reach(adjF, inGates, (i) => !!B[i] && !keep[i]);
  const keep0 = keep.slice();
  for (let i = 0; i < ids.length; i++) if ((kOut[i] && F[i] && !keep[i]) || (kIn[i] && B[i] && !keep[i])) keep[i] = 1;
  const finalLinks = live.filter((l) => l.alive && keep[idx.get(l.from)!] && keep[idx.get(l.to)!]);
  stats.prunedLinks = live.filter((l) => l.alive).length - finalLinks.length;

  // Match the finished topology before changing speeds, so a correction never renumbers links or silently widens to a whole way.
  const joinedNode = (id: number) => {
    const n = alias.get(id) ?? id;
    return joinRemap.get(n) ?? n;
  };
  const speedSections = (cfg.speedLimitOverrides ?? []).map((override) => {
    const matches = ways.filter((w) => w.id === override.way);
    const section = matches.length === 1 && Number.isFinite(override.mph) && override.mph > 0
      ? speedLimitSection(matches[0], finalLinks, override.fromNode, override.toNode, joinedNode) : [];
    return { override, section };
  });
  const speedClaims = new Map<Link, number>();
  for (const { section } of speedSections) for (const link of section) speedClaims.set(link, (speedClaims.get(link) ?? 0) + 1);
  for (const { override, section } of speedSections) {
    const label = `way/${override.way}, node/${override.fromNode} to node/${override.toNode}`;
    if (!section.length) stats.speedLimitOverridesUnmatched.push(`${label}: invalid speed or no unambiguous chain of whole links`);
    else if (section.some((l) => speedClaims.get(l)! > 1)) stats.speedLimitOverridesUnmatched.push(`${label}: overlaps another speed limit override`);
    else for (const l of section) l.speed = override.mph * PARAMS.mph;
  }

  const used = new Set<number>();
  for (const l of finalLinks) (used.add(l.from), used.add(l.to));
  const nodeIds = ids.filter((id) => used.has(id));
  const surfaceNodes = new Set(finalLinks.filter((l) => l.cls !== 'motorway').flatMap((l) => [l.from, l.to]));
  const hasOut = new Set(finalLinks.map((l) => l.from));
  const hasIn = new Set(finalLinks.map((l) => l.to));
  // Links on a boundary street count as inside even though their centerline lies on the polygon edge.
  const onBoundary = (l: Link, mid: Pt) =>
    l.cls !== 'motorway' &&
    (cfg.boundary ?? []).some((b) =>
      typeof b === 'string'
        ? l.name === b
        : (b.name === undefined || l.name === b.name) && (b.ref === undefined || l.name === b.ref) && (b.class === undefined || l.cls === b.class),
    ) &&
    distToRing(mid, studyPoly) <= PARAMS.boundaryReachM;
  const boundaryNodes = new Set<number>();
  for (const l of finalLinks) {
    const g = l.geometry;
    if (onBoundary(l, pointAlong(g, polylineLength(g) / 2))) (boundaryNodes.add(l.from), boundaryNodes.add(l.to));
  }
  const nodeIndex = new Map(nodeIds.map((id, i) => [id, i]));
  const linkIndex = new Map(finalLinks.map((l, i) => [l, i]));

  const inLinks = new Map<number, Link[]>();
  for (const l of finalLinks) {
    if (!inLinks.has(l.to)) inLinks.set(l.to, []);
    inLinks.get(l.to)!.push(l);
  }
  const outNodes: NetNode[] = nodeIds.map((id, i) => {
    const ins = inLinks.get(id) ?? [];
    let control: NodeControl;
    if (signal.has(id)) control = 'signal';
    else if (circle.has(id)) control = 'traffic_circle';
    else if (allWay.has(id)) control = 'all_way_stop';
    else {
      const k = ins.filter((l) => l.stopAtEnd).length;
      control = k === 0 ? 'uncontrolled' : k === ins.length ? 'all_way_stop' : 'two_way_stop';
    }
    for (const l of ins) l.stopAtEnd = control === 'all_way_stop' || (control === 'two_way_stop' && l.stopAtEnd);
    const p = xyOf(id);
    const node: NetNode = {
      id: i,
      osmId: id,
      x: round1(p[0]),
      y: round1(p[1]),
      control,
      gate: gates.has(id),
      inStudyArea: surfaceNodes.has(id) && (pointInPolygon(p, studyPoly) || (boundaryNodes.has(id) && distToRing(p, studyPoly) <= PARAMS.boundaryReachM)),
    };
    if (marked.has(id)) node.markedCrossing = true;
    if (node.gate) {
      // Trips can enter at a gate with an outgoing link from which the main network is reachable, and leave at
      // one with an incoming link reachable from it.
      const k = idx.get(id)!;
      node.canEnter = hasOut.has(id) && (!!keep0[k] || !!B[k]);
      node.canExit = hasIn.has(id) && (!!keep0[k] || !!F[k]);
    }
    return node;
  });

  const outLinks: NetLink[] = finalLinks.map((l, i) => {
    const drawn = l.geometry.map((p): [number, number] => [round1(p[0]), round1(p[1])]);
    const length = round1(polylineLength(drawn));
    const mid = pointAlong(drawn, length / 2);
    const fromBearing = endBearing(l.geometry, true, l.fromPt);
    const toBearing = endBearing(l.geometry, false, l.toPt);
    // Merged-junction connectors are removed here, once, so the simulator and the app read the same movement geometry; `length` stays.
    const geometry = straightenLink({ geometry: drawn, fromBearing, toBearing }).map((p): [number, number] => [round1(p[0]), round1(p[1])]);
    const link: NetLink = {
      id: i,
      osmWayId: l.osmWayId,
      from: nodeIndex.get(l.from)!,
      to: nodeIndex.get(l.to)!,
      reverse: l.rev && linkIndex.has(l.rev) ? linkIndex.get(l.rev)! : null,
      name: l.name,
      class: l.cls,
      lanes: turnLaneCount(l) ?? l.lanes,
      speedLimit: Math.round(l.speed * 100) / 100,
      length,
      geometry,
      fromBearing,
      toBearing,
      stopAtEnd: l.stopAtEnd,
      humps: [...l.humps].sort((a, b) => a - b),
      inStudyArea: l.cls !== 'motorway' && (pointInPolygon(mid, studyPoly) || onBoundary(l, mid)),
      sidewalk: l.sidewalk,
    };
    if (l.leftLanes > 0) link.leftLanes = l.leftLanes;
    if (l.bikeLane) link.bikeLane = true;
    if (l.bikeRoute) link.bikeRoute = true;
    const cr = [...new Set(l.crossings.filter((c) => c > 0 && c < length))].sort((a, b) => a - b);
    if (cr.length) link.crossings = cr;
    return link;
  });


  // Turn restrictions: OSM `restriction` relations with a from way, a via node and a to way ban a motor-vehicle movement between the
  // links of those ways at that junction. `no_u_turn` is skipped (the simulator already forbids U-turns except at dead ends); via-way
  // restrictions and ones that exempt motor cars are skipped; time-conditional ones apply to the demand periods whose window they overlap.
  const turnBans: TurnBan[] = [];
  const banKey = new Set<string>();
  const addBan = (from: Link, to: Link, periods: string[]) => {
    const f = linkIndex.get(from)!;
    const t = linkIndex.get(to)!;
    const k = `${f}>${t}|${periods.join(',')}`;
    if (banKey.has(k)) return;
    banKey.add(k);
    turnBans.push(periods.length ? { from: f, to: t, periods } : { from: f, to: t });
    if (periods.length) stats.turnBansTimed++;
    else stats.turnBans++;
  };
  const windows = cfg.periodWindows ?? {};
  const conditionalPeriods = (spec: string): string[] => {
    const hit = new Set<string>();
    for (const group of spec.split(';')) {
      if (/\b(Su|Sa)\b/.test(group) && !/\bMo\b/.test(group) && !/\bFr\b/.test(group)) continue;
      const times = [...group.matchAll(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g)].map((m) => [+m[1] + +m[2] / 60, +m[3] + +m[4] / 60]);
      for (const [id, [ps, pe]] of Object.entries(windows)) {
        if (!times.length || times.some(([a, b]) => a < pe && b > ps)) hit.add(id);
      }
    }
    return [...hit];
  };
  for (const r of restrictions) {
    const t = r.tags ?? {};
    const except = (t.except ?? '').split(';');
    let kind = t.restriction;
    let periods: string[] = [];
    if (!kind && t['restriction:conditional']) {
      const m = /^\s*(\w+)\s*@\s*\((.*)\)\s*$/.exec(t['restriction:conditional']);
      if (m) {
        kind = m[1];
        periods = conditionalPeriods(m[2]);
        if (!periods.length) {
          stats.restrictionsSkipped++;
          continue;
        }
      }
    }
    const via = (r.members ?? []).filter((m) => m.role === 'via');
    const from = (r.members ?? []).find((m) => m.role === 'from' && m.type === 'way');
    const to = (r.members ?? []).find((m) => m.role === 'to' && m.type === 'way');
    if (!kind || !/^(no|only)_(left_turn|right_turn|straight_on)$/.test(kind) || except.some((e) => ['motorcar', 'motor_vehicle', 'vehicle'].includes(e)) || via.length !== 1 || via[0].type !== 'node' || !from || !to) {
      stats.restrictionsSkipped++;
      continue;
    }
    const viaG = joinedNode(via[0].ref);
    const ins = finalLinks.filter((l) => l.to === viaG && l.ways.includes(from.ref));
    const outs = finalLinks.filter((l) => l.from === viaG && l.ways.includes(to.ref));
    if (!ins.length || !outs.length) {
      stats.restrictionsUnresolved++;
      continue;
    }
    for (const a of ins) {
      if (kind.startsWith('no_')) for (const b of outs) a.rev !== b && addBan(a, b, periods);
      else for (const o of finalLinks) if (o.from === viaG && !outs.includes(o) && a.rev !== o) addBan(a, o, periods);
    }
  }

  // Freeway reachability check: an on-ramp (a surface node a freeway link leaves) must reach a mainline exit gate over freeway links, and an
  // off-ramp (a freeway link arrives) must be reachable from a mainline entry gate. A freeway-class link that runs from one surface node to another (a ramp-to-ramp connector, such as Glenwood Glade to Broadway Terrace) is not a ramp. Violations are listed in the stats.
  {
    const fwOut = new Map<number, number[]>();
    const fwIn = new Map<number, number[]>();
    const surfTouch = new Set<number>();
    for (const l of outLinks) {
      if (l.class === 'motorway') {
        (fwOut.get(l.from) ?? fwOut.set(l.from, []).get(l.from)!).push(l.to);
        (fwIn.get(l.to) ?? fwIn.set(l.to, []).get(l.to)!).push(l.from);
      } else (surfTouch.add(l.from), surfTouch.add(l.to));
    }
    const walk = (start: number, adj: Map<number, number[]>, goal: (id: number) => boolean) => {
      const seen = new Set([start]);
      const st = [start];
      while (st.length) {
        const u = st.pop()!;
        for (const v of adj.get(u) ?? []) {
          if (seen.has(v)) continue;
          if (goal(v)) return true;
          seen.add(v);
          st.push(v);
        }
      }
      return false;
    };
    const streetsAt = (id: number) => [...new Set(outLinks.filter((l) => l.class !== 'motorway' && (l.from === id || l.to === id)).map((l) => l.name).filter(Boolean))];
    for (const n of outNodes) {
      if (!surfTouch.has(n.id)) continue;
      if (fwOut.has(n.id) && !walk(n.id, fwOut, (v) => surfTouch.has(v) || (outNodes[v].gate && !!outNodes[v].canExit))) stats.freewayRampViolations.push({ kind: 'on', node: n.id, streets: streetsAt(n.id) });
      if (fwIn.has(n.id) && !walk(n.id, fwIn, (v) => surfTouch.has(v) || (outNodes[v].gate && !!outNodes[v].canEnter))) stats.freewayRampViolations.push({ kind: 'off', node: n.id, streets: streetsAt(n.id) });
    }
  }

  const warnM = cfg.gateSignalWarnM ?? 60;
  const sigJunctions = outNodes.filter((n) => n.control === 'signal');
  for (const g of outNodes) {
    if (!g.gate) continue;
    let best = Infinity;
    for (const sNode of sigJunctions) best = Math.min(best, Math.hypot(sNode.x - g.x, sNode.y - g.y));
    if (best <= warnM) stats.gatesNearSignal.push({ gate: g.id, distM: Math.round(best), street: outLinks.find((l) => l.from === g.id || l.to === g.id)?.name ?? '' });
  }

  for (const m of applySignalObservations(outNodes, outLinks, cfg.signalObservations ?? [], (lat, lon) => proj.fwd(lon, lat) as [number, number])) stats.signalObservationsUnmatched.push(m);

  return {
    network: {
      version: 1,
      id: cfg.id,
      name: cfg.name,
      origin: { lon: lon0, lat: lat0 },
      bbox: cfg.bbox,
      studyArea: cfg.studyArea,
      nodes: outNodes,
      links: outLinks,
      ...(turnBans.length ? { turnBans } : {}),
    },
    stats,
  };
}
