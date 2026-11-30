// Static free-flow assignment for the demand builder. No I/O.
// Mirrors the simulator's router (crates/sim/src/route.rs, eff.rs, topo.rs, params.rs): a link-based shortest path whose cost is
//   link time (length / speed limit + hump penalty) x class weight  +  per movement: turn penalty + control delay + traversal time.
// Route choice is probit stochastic loading [DaganzoSheffi1977], [Sheffi1985] ch. 11.2: each draw samples the cost of each approach plus its
// outgoing movement, and of a terminal link. Its normal error has variance `dispersion` x cost, truncated at zero. Load each flow on its shortest path on
// those costs; flows are split equally over the draws (dispersion 0 gives all-or-nothing). The simulator draws the same distribution once per
// driver (crates/sim/src/route.rs, `Perceived`); here the drivers of one draw share it.
// Movement length uses the same corner/Bezier estimate as the simulator; the signal and stop delays are the fixed free-flow constants.
import { readFileSync } from 'node:fs';
export type Pt = [number, number];
export interface ALink { id: number; from: number; to: number; length: number; speedLimit: number; geometry?: Pt[]; class: string; humps?: number[]; stopAtEnd?: boolean; name?: string; fromBearing?: number; toBearing?: number }
export interface ANode { id: number; x: number; y: number; control: string; gate?: boolean }
export interface ATurnBan { from: number; to: number; periods?: string[] }

/** Constants copied from crates/sim/src/params.rs (each is an ASSUMPTION there too), except the control delays, which both routers read from crates/sim/data/node-delays.json (written by tools/node-delays.ts). */
const NODE_DELAYS = JSON.parse(readFileSync(new URL('../../crates/sim/data/node-delays.json', import.meta.url), 'utf8')) as { signal: number; allWayStop: number; minorStop: number; circle: number };
export interface RouteParams {
  localCostFactor: number; turnRightS: number; turnLeftS: number; turnUS: number;
  delaySignalS: number; delayAllwayS: number; delayMinorS: number; delayCircleS: number;
  humpPenaltyS: number; vRight: number; vLeft: number; vUturn: number; vCircle: number; rCircle: number; rNode: number;
}
export const SIM_ROUTE_PARAMS: RouteParams = {
  localCostFactor: 1.25, turnRightS: 1, turnLeftS: 4, turnUS: 25, delaySignalS: NODE_DELAYS.signal, delayAllwayS: NODE_DELAYS.allWayStop, delayMinorS: NODE_DELAYS.minorStop, delayCircleS: NODE_DELAYS.circle,
  humpPenaltyS: 3, vRight: 4, vLeft: 5, vUturn: 3, vCircle: 5, rCircle: 7, rNode: 6,
};

const RANK: Record<string, number> = { motorway: 0, primary: 1, secondary: 2, tertiary: 3, residential: 4, service: 5 };
const normAngle = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
/** crates/sim/src/model.rs LEG_PROBE_M */
const LEG_PROBE_M = 25;
/** crates/sim/src/params.rs MID_BLOCK_MIN_M (ASSUMPTION there) */
export const MID_BLOCK_MIN_M = 20;
const mod360 = (b: number) => ((b % 360) + 360) % 360;
const bearingHeading = (b: number) => normAngle(((90 - b) * Math.PI) / 180);

/** Direction (degrees from north) of link `l` leaving its start node (`start`) or, reversed, its end node; as `Network::leg_bearing` (crates/sim/src/model.rs). */
export function legBearing(l: ALink, start: boolean, pts: Pt[]): number {
  if (start && l.fromBearing !== undefined) return mod360(l.fromBearing);
  if (!start && l.toBearing !== undefined) return mod360(l.toBearing + 180);
  const p = start ? pts : pts.slice().reverse();
  let left = LEG_PROBE_M, q = p[p.length - 1];
  for (let i = 0; i + 1 < p.length; i++) {
    const d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    if (d >= left && d > 1e-9) { const u = left / d; q = [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]; break; }
    left -= d;
  }
  return mod360((Math.atan2(q[0] - p[0][0], q[1] - p[0][1]) * 180) / Math.PI);
}

interface Geo { pts: Pt[]; cum: number[]; scale: number }
export interface Graph {
  nLinks: number;
  length: Float64Array; to: Int32Array; from: Int32Array;
  /** link cost seconds, already weighted: (length / limit + humps) x class weight */
  cost: Float64Array;
  /** CSR adjacency over links: movements of link a are mvStart[a] .. mvStart[a+1] */
  mvStart: Int32Array; mvTo: Int32Array; mvCost: Float64Array; mvFrom: Int32Array;
  /** node id -> indices (positions in the link list given to `buildGraph`) of its outgoing / incoming links */
  outLinks: Map<number, number[]>; inLinks: Map<number, number[]>;
  /** movements removed by turn bans in this period */
  banned: number;
  /** approaches that yield at a two-way stop (same rule as the simulator) */
  minor: boolean[];
  /** links long enough to hold a trip's address (stop position minus emerge position at least MID_BLOCK_MIN_M, crates/sim/src/sim/curb.rs) */
  curbBlock?: Uint8Array;
  /** gate node ids */
  gates?: Set<number>;
}

function linkPoint(g: Geo, s: number, off: number): { p: Pt; h: number } {
  const gs = Math.min(Math.max(s / g.scale, 0), g.cum[g.cum.length - 1]);
  let i = 0;
  while (i + 2 < g.pts.length && g.cum[i + 1] < gs) i++;
  const p0 = g.pts[i], p1 = g.pts[i + 1];
  const seg = Math.max(g.cum[i + 1] - g.cum[i], 1e-9);
  const u = Math.min(Math.max((gs - g.cum[i]) / seg, 0), 1);
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], h = Math.atan2(dy, dx);
  return { p: [p0[0] + dx * u + off * Math.sin(h), p0[1] + dy * u - off * Math.cos(h)], h };
}

/** Build the movement graph for one period (`period` selects the time-conditional turn bans). `controlDelayS` gives a measured control delay per approach link (position in `links`); a finite value replaces the constant of that approach's control type, NaN keeps the constant. */
export function buildGraph(nodes: ANode[], links: ALink[], bans: ATurnBan[], period: string | null, prm: RouteParams = SIM_ROUTE_PARAMS, controlDelayS?: ArrayLike<number>): Graph {
  const nl = links.length;
  const nodeIdx = new Map(nodes.map((n, i) => [n.id, i]));
  const linkIdx = new Map(links.map((l, i) => [l.id, i]));
  const geo: Geo[] = links.map((l) => {
    let pts = l.geometry && l.geometry.length >= 2 ? l.geometry : null;
    if (!pts) { const a = nodes[nodeIdx.get(l.from)!], b = nodes[nodeIdx.get(l.to)!]; pts = [[a.x, a.y], [b.x, b.y]]; }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const glen = Math.max(cum[cum.length - 1], 1e-6);
    const len = l.length > 1 ? l.length : Math.max(glen, 5);
    return { pts, cum, scale: len / glen };
  });
  const length = Float64Array.from(links.map((l, i) => (l.length > 1 ? l.length : Math.max(geo[i].cum[geo[i].cum.length - 1], 5))));
  const limit = links.map((l) => Math.max(l.speedLimit, 1));
  const stopPos = links.map((_, i) => length[i] - Math.min(prm.rNode, 0.25 * length[i]));
  const emergePos = links.map((_, i) => Math.min(prm.rNode, 0.25 * length[i]));
  const ins = new Map<number, number[]>(), outs = new Map<number, number[]>();
  links.forEach((l, i) => {
    (outs.get(l.from) ?? outs.set(l.from, []).get(l.from)!).push(i);
    (ins.get(l.to) ?? ins.set(l.to, []).get(l.to)!).push(i);
  });
  // Minor approaches at two-way stops and uncontrolled-priority nodes (eff.rs).
  const minor = new Array<boolean>(nl).fill(false);
  for (const n of nodes) {
    if (n.control !== 'two_way_stop') continue;
    const li = ins.get(n.id) ?? [];
    if (!li.length) continue;
    const flagged = li.filter((l) => links[l].stopAtEnd);
    const rk = (l: number) => RANK[links[l].class] ?? 4;
    if (flagged.length) {
      for (const l of flagged) minor[l] = true;
      const minr = Math.min(...li.map(rk));
      for (const l of li) if (rk(l) > minr) minor[l] = true;
    } else {
      const maxr = Math.max(...li.map(rk)), minr = Math.min(...li.map(rk));
      if (maxr > minr) for (const l of li) if (rk(l) === maxr) minor[l] = true;
    }
  }
  const banSet = new Set<number>();
  for (const b of bans) if (!b.periods?.length || (period !== null && b.periods.includes(period))) {
    const a = linkIdx.get(b.from), c = linkIdx.get(b.to);
    if (a !== undefined && c !== undefined) banSet.add(a * nl + c);
  }
  const mvTo: number[] = [], mvCost: number[] = [], mvFrom: number[] = [], mvStart = new Int32Array(nl + 1);
  let nBanned = 0;
  for (let a = 0; a < nl; a++) {
    mvStart[a] = mvTo.length;
    const node = nodes[nodeIdx.get(links[a].to)!];
    const bs = outs.get(links[a].to) ?? [];
    const deadEnd = bs.length === 1;
    const A = linkPoint(geo[a], stopPos[a], 1.8);
    // Turn class and circle arc from the street's direction at the node (topo.rs build_movements); the corner length below keeps the local geometry.
    const hArr = bearingHeading(legBearing(links[a], false, geo[a].pts) + 180);
    for (const b of bs) {
      const B = linkPoint(geo[b], emergePos[b], 1.8);
      const hLeave = bearingHeading(legBearing(links[b], true, geo[b].pts));
      const d = normAngle(hLeave - hArr);
      const sharp = Math.abs(d) <= 2.88 && !!links[a].name && !!links[b].name && links[a].name !== links[b].name;
      const kind = Math.abs(d) > 2.6 && !sharp ? 'u' : d > 0.52 ? 'l' : d < -0.52 ? 'r' : 't';
      if (kind === 'u' && !deadEnd) continue;
      if (banSet.has(a * nl + b)) { nBanned++; continue; }
      const circle = node.control === 'traffic_circle';
      const vlim = Math.min(limit[a], limit[b]);
      const vt = circle ? Math.min(prm.vCircle, vlim) : kind === 't' ? vlim * 1.4 : kind === 'r' ? Math.min(prm.vRight, vlim) : kind === 'l' ? Math.min(prm.vLeft, vlim) : Math.min(prm.vUturn, vlim);
      // Movement length: Bezier control point at the intersection of the in-ray and the out-ray (topo.rs build_movements).
      const cx = Math.cos(A.h), cy = Math.sin(A.h), dx = Math.cos(B.h), dy = Math.sin(B.h);
      const det = cx * -dy - cy * -dx;
      const chord = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]);
      let x: Pt = [(A.p[0] + B.p[0]) / 2, (A.p[1] + B.p[1]) / 2];
      if (Math.abs(det) > 0.2) {
        const rx = B.p[0] - A.p[0], ry = B.p[1] - A.p[1];
        const s = (rx * -dy - ry * -dx) / det;
        if (Math.abs(s) < 3 * Math.max(chord, 1)) x = [A.p[0] + s * cx, A.p[1] + s * cy];
      }
      const l1 = Math.hypot(x[0] - A.p[0], x[1] - A.p[1]), l2 = Math.hypot(B.p[0] - x[0], B.p[1] - x[1]);
      let len = Math.max((2 * chord + l1 + l2) / 3, 4);
      if (circle) {
        const aIn = (((hArr + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const aOut = ((hLeave % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const arc = (((aOut - aIn) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        len = Math.max(prm.rCircle * arc + 4, 10);
      }
      let c = kind === 'r' ? prm.turnRightS : kind === 'l' ? prm.turnLeftS : kind === 'u' ? prm.turnUS : 0;
      const ctrl = node.control === 'signal' ? prm.delaySignalS : node.control === 'all_way_stop' ? prm.delayAllwayS : node.control === 'two_way_stop' ? (minor[a] ? prm.delayMinorS : 0) : node.control === 'traffic_circle' ? prm.delayCircleS : 0;
      const meas = controlDelayS?.[a];
      c += ctrl > 0 && meas !== undefined && Number.isFinite(meas) ? meas : ctrl;
      mvTo.push(b); mvFrom.push(a); mvCost.push(c + len / Math.min(vt, vlim));
    }
  }
  mvStart[nl] = mvTo.length;
  const cost = new Float64Array(nl);
  for (let l = 0; l < nl; l++) {
    const w = links[l].class === 'residential' || links[l].class === 'service' ? prm.localCostFactor : 1;
    cost[l] = (length[l] / limit[l] + prm.humpPenaltyS * (links[l].humps?.length ?? 0)) * w;
  }
  const outLinks = outs, inLinks = ins;
  const curbBlock = Uint8Array.from(links.map((_, i) => (stopPos[i] - emergePos[i] >= MID_BLOCK_MIN_M ? 1 : 0)));
  const gates = new Set(nodes.filter((n) => n.gate).map((n) => n.id));
  return { nLinks: nl, length, to: Int32Array.from(links.map((l) => l.to)), from: Int32Array.from(links.map((l) => l.from)), cost, mvStart, mvTo: Int32Array.from(mvTo), mvCost: Float64Array.from(mvCost), mvFrom: Int32Array.from(mvFrom), outLinks, inLinks, banned: nBanned, minor, curbBlock, gates };
}

export class MinHeap {
  k = new Float64Array(64); v = new Float64Array(64); n = 0;
  /** Key of the entry `take` last removed. */
  topKey = 0;
  get size() { return this.n; }
  /** Smallest key; only when not empty. */
  get minKey() { return this.k[0]; }
  push(key: number, val: number) {
    if (this.n === this.k.length) {
      const k2 = new Float64Array(2 * this.n), v2 = new Float64Array(2 * this.n);
      k2.set(this.k); v2.set(this.v); this.k = k2; this.v = v2;
    }
    const { k, v } = this;
    let i = this.n++; k[i] = key; v[i] = val;
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; const tk = k[p]; k[p] = k[i]; k[i] = tk; const tv = v[p]; v[p] = v[i]; v[i] = tv; i = p; }
  }
  /** Removes the smallest entry and returns its value; its key is left in `topKey`. */
  take(): number {
    const { k, v } = this;
    this.topKey = k[0];
    const top = v[0];
    const n = --this.n;
    if (n) {
      k[0] = k[n]; v[0] = v[n];
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < n && k[l] < k[m]) m = l;
        if (r < n && k[r] < k[m]) m = r;
        if (m === i) break;
        const tk = k[m]; k[m] = k[i]; k[i] = tk; const tv = v[m]; v[m] = v[i]; v[i] = tv; i = m;
      }
    }
    return top;
  }
  pop(): [number, number] {
    const val = this.take();
    return [this.topKey, val];
  }
}

/** Standard normal quantile (P. J. Acklam's rational approximation, relative error below 1.2e-9). */
export function invNorm(p: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const tail = (q: number) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Seeded standard normal deviate per (draw, key). */
export function drawZ(draw: number, key: number): number {
  let z = (Math.imul(draw + 1, 0x9e3779b1) ^ Math.imul(key + 1, 0x85ebca6b)) | 0;
  z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d); z = Math.imul(z ^ (z >>> 12), 0x297a2d39); z ^= z >>> 15;
  return invNorm(((z >>> 0) + 0.5) / 4294967296);
}

/** Perceived cost of an element of cost `c` (s): normal with mean c and variance dispersion x c, truncated at zero [Sheffi1985] eq. 11.12. */
export const perceive = (c: number, dispersion: number, draw: number, key: number): number => (dispersion > 0 && isFinite(c) ? Math.max(0, c + Math.sqrt(dispersion * Math.max(c, 0)) * drawZ(draw, key)) : c);

/** One draw of perceived costs for the whole network (step 1 of the probit loading algorithm [Sheffi1985] ch. 11.2): a view of `g` with perceived movement costs, and perceived link costs. */
export function perceivedGraph(g: Graph, cost: ArrayLike<number>, dispersion: number, draw: number): { g: Graph; cost: Float64Array } {
  if (!(dispersion > 0)) return { g, cost: Float64Array.from(cost) };
  const pc = Float64Array.from(cost, (c, l) => perceive(c, dispersion, draw, 2 * l));
  // Store the difference so the existing additive graph charges one perceived approach + turn
  // for each movement and one perceived terminal link, just like the simulation.
  const mv = Float64Array.from(g.mvCost, (turn, m) => {
    const approach = g.mvFrom[m];
    return perceive(cost[approach] + turn, dispersion, draw, 2 * m + 1) - pc[approach];
  });
  return { g: { ...g, mvCost: mv }, cost: pc };
}

/** Shortest-path tree from `origin` over link states. Returns per-link arrival cost and predecessor link (-1 for first links). */
export function treeFrom(g: Graph, origin: number, noiseOf: ((l: number) => number) | null, cost: ArrayLike<number> = g.cost): { dist: Float64Array; pred: Int32Array } {
  const dist = new Float64Array(g.nLinks).fill(Infinity), pred = new Int32Array(g.nLinks).fill(-1);
  const heap = new MinHeap();
  const c = (l: number) => cost[l] * (noiseOf ? noiseOf(l) : 1);
  for (const l of g.outLinks.get(origin) ?? []) { dist[l] = c(l); heap.push(dist[l], l); }
  while (heap.size) {
    const a = heap.take(), d = heap.topKey;
    if (d > dist[a]) continue;
    for (let m = g.mvStart[a]; m < g.mvStart[a + 1]; m++) {
      const b = g.mvTo[m], nd = d + g.mvCost[m] + c(b);
      if (nd < dist[b]) { dist[b] = nd; pred[b] = a; heap.push(nd, b); }
    }
  }
  return { dist, pred };
}

/** `via`: the flow must make the movement from link `a` onto link `b` (link positions): an assumed movement flow, the simulator's `via` (calibration round 20, ASSUMPTION). */
export interface OdFlow { origin: number; destination: number; via?: { a: number; b: number }; mode?: string }
/**
 * A route property a count can constrain: a turning movement (link `a` followed at once by link `b`) or a path (the route uses link `first` and later link `last`),
 * with link indices as positions in the link list given to `buildGraph`.
 */
export type Feature = { kind: 'move'; a: number; b: number } | { kind: 'path'; first: number; last: number; links?: number[]; junction?: boolean } | { kind: 'any'; links: number[] };
/** Sparse link shares per flow, CSR: flow k uses links[start[k] .. start[k+1]] with share (0..1] each; unroutable flows have none. `feat` (when features were given) holds per flow the share of its routes that have each feature. */
export interface Assignment { start: Int32Array; link: Int32Array; share: Float32Array; routable: Uint8Array; origin: Int32Array; destination: Int32Array; feat?: { start: Int32Array; id: Int32Array; share: Float32Array } }

/** Features of one route (links in travel order): indices into `feats` that the route has. `byLink` maps a link to the features that start or end on it. */
export function featureIndex(feats: Feature[]): Map<number, number[]> {
  const m = new Map<number, number[]>();
  feats.forEach((f, i) => { for (const k of f.kind === 'move' ? [f.a] : f.kind === 'path' ? [f.first] : f.links) (m.get(k) ?? m.set(k, []).get(k)!).push(i); });
  return m;
}
/** A route has an `any` feature once, however many of its links it uses (one vehicle counted once per street run, as the simulator's select-link records). */
export function routeFeatures(route: ArrayLike<number>, feats: Feature[], idx: Map<number, number[]>, out: number[] = []): number[] {
  const start = out.length;
  for (let i = 0; i < route.length; i++) for (const f of idx.get(route[i]) ?? []) {
    const ft = feats[f];
    if (ft.kind === 'move') {
      if (route[i + 1] === ft.b) out.push(f);
    } else if (ft.kind === 'any') {
      if (out.indexOf(f, start) < 0) out.push(f);
    } else if (ft.links) {
      if (ft.links.length && ft.links.every((link, j) => route[i + j] === link) && out.indexOf(f, start) < 0) out.push(f);
    }
  }
  return out;
}

/** One all-or-nothing pass: the shortest path of every flow (links in reverse path order), or null when the destination cannot be reached. */
function aonPaths(g: Graph, flows: OdFlow[], byOrigin: Map<number, number[]>, cost: ArrayLike<number>): (number[] | null)[] {
  const out = new Array<number[] | null>(flows.length).fill(null);
  for (const [o, ks] of byOrigin) {
    const { dist, pred } = treeFrom(g, o, null, cost);
    for (const k of ks) {
      let best = -1, bd = Infinity;
      for (const l of g.inLinks.get(flows[k].destination) ?? []) if (dist[l] < bd) { bd = dist[l]; best = l; }
      if (best < 0 || !isFinite(bd)) continue;
      const p: number[] = [];
      for (let l = best; l >= 0; l = pred[l]) p.push(l);
      out[k] = p;
    }
  }
  return out;
}
const groupByOrigin = (flows: OdFlow[]) => {
  const byOrigin = new Map<number, number[]>();
  flows.forEach((f, k) => (byOrigin.get(f.origin) ?? byOrigin.set(f.origin, []).get(f.origin)!).push(k));
  return byOrigin;
};
function toAssignment(flows: OdFlow[], accum: Map<number, number>[], ok: number[], featAccum?: Map<number, number>[]): Assignment {
  const routable = new Uint8Array(flows.length);
  const start = new Int32Array(flows.length + 1);
  const link: number[] = [], share: number[] = [];
  flows.forEach((_, k) => {
    start[k] = link.length;
    if (ok[k] > 0) { routable[k] = 1; for (const [l, c] of accum[k]) { link.push(l); share.push(c / ok[k]); } }
  });
  start[flows.length] = link.length;
  let feat: Assignment['feat'];
  if (featAccum) {
    const fs = new Int32Array(flows.length + 1), fi: number[] = [], fh: number[] = [];
    flows.forEach((_, k) => { fs[k] = fi.length; if (ok[k] > 0) for (const [f, c] of featAccum[k]) { fi.push(f); fh.push(c / ok[k]); } });
    fs[flows.length] = fi.length;
    feat = { start: fs, id: Int32Array.from(fi), share: Float32Array.from(fh) };
  }
  return { start, link: Int32Array.from(link), share: Float32Array.from(share), routable, origin: Int32Array.from(flows.map((f) => f.origin)), destination: Int32Array.from(flows.map((f) => f.destination)), feat };
}

/**
 * Assign every flow to its free-flow generalized-cost shortest path(s). Node ids in flows and link `from`/`to` are node ids; link
 * indices in the result are positions in `links` (what `buildGraph` was given).
 */
export function assign(g: Graph, flows: OdFlow[], draws = 1, dispersion = 0, feats: Feature[] = [], onRoute?: MsaOptions['onRoute']): Assignment {
  if (flows.some((f) => f.via)) throw new Error('assign: flows with a via movement need the msa assignment');
  const byOrigin = groupByOrigin(flows);
  const accum: Map<number, number>[] = flows.map(() => new Map());
  const fAccum: Map<number, number>[] = flows.map(() => new Map());
  const fIdx = featureIndex(feats);
  const ok = new Array<number>(flows.length).fill(0);
  for (let dr = 0; dr < draws; dr++) {
    const pg = perceivedGraph(g, g.cost, dispersion, dr);
    const paths = aonPaths(pg.g, flows, byOrigin, pg.cost);
    paths.forEach((p, k) => {
      if (!p) return;
      ok[k]++;
      for (const l of p) accum[k].set(l, (accum[k].get(l) ?? 0) + 1);
      if (feats.length || onRoute) {
        const route = p.slice().reverse();
        onRoute?.(k, route);
        for (const f of routeFeatures(route, feats, fIdx)) fAccum[k].set(f, (fAccum[k].get(f) ?? 0) + 1);
      }
    });
  }
  return toAssignment(flows, accum, ok, feats.length ? fAccum : undefined);
}

/** Volume-delay function: link cost multiplier at volume x over capacity c, 1 + alpha (x / c)^beta. Form of the BPR function [Spiess1990]; alpha and beta are ASSUMPTION values (the usual 0.15 and 4). */
export const bprFactor = (x: number, c: number, alpha: number, beta: number) => (c > 0 && isFinite(c) ? 1 + alpha * Math.pow(x / c, beta) : 1);

export interface MsaOptions {
  /** Passes averaged (the step of pass n is 1 / n [PowellSheffi1982]); 1 gives a single loading at the starting costs. */
  iterations: number;
  /** Draws of perceived costs in each pass; the shares of a flow are the fractions of its routes that use a link. */
  drawsPerPass: number;
  alpha: number; beta: number;
  /** Route-choice dispersion (s): variance of a perceived cost per second of cost, as in the simulator (`ROUTE_DISPERSION_S`). */
  dispersion: number;
  /** Capacity per link in veh/h (Infinity: no delay on the link). */
  capacity: ArrayLike<number>;
  /** Extra perceived cost per link in seconds added to the free-flow cost before the volume-delay factor (measured delay from a simulator run, already weighted by class). */
  extraCost?: ArrayLike<number>;
  /** Route features whose share per flow is recorded (turning movements, paths). */
  features?: Feature[];
  /** Called with every route loaded (flow index, links in order), each pass and draw; for tools that need the routes themselves (tools/cordon-prior.ts). */
  onRoute?: (k: number, route: number[]) => void;
}
export interface MsaResult extends Assignment {
  /** Link volumes (veh/h) of the averaged assignment at the given flow volumes. */
  linkVolume: Float64Array;
  /** Relative change of the link volumes at the last pass, sum |x_n - x_(n-1)| / sum x_n. */
  relChange: number;
  passes: number;
}

interface Reverse { predStart: Int32Array; predMv: Int32Array }
const reverseCache = new WeakMap<Graph, Reverse>();
function reverseOf(g: Graph): Reverse {
  let r = reverseCache.get(g);
  if (r) return r;
  const nm = g.mvTo.length, cnt = new Int32Array(g.nLinks + 1);
  for (let m = 0; m < nm; m++) cnt[g.mvTo[m] + 1]++;
  for (let l = 0; l < g.nLinks; l++) cnt[l + 1] += cnt[l];
  const fill = cnt.slice(0, g.nLinks), predMv = new Int32Array(nm);
  for (let m = 0; m < nm; m++) predMv[fill[g.mvTo[m]]++] = m;
  r = { predStart: cnt, predMv };
  reverseCache.set(g, r);
  return r;
}

/** Cost-to-go from the start of every link to node `dest` (the simulator's per-destination table): link cost plus, per movement, its cost and the next link's cost-to-go. */
export function costToGo(g: Graph, dest: number, cost: ArrayLike<number>): Float64Array {
  const { predStart, predMv } = reverseOf(g);
  const h = new Float64Array(g.nLinks).fill(Infinity);
  const heap = new MinHeap();
  for (const l of g.inLinks.get(dest) ?? []) { h[l] = cost[l]; heap.push(h[l], l); }
  while (heap.size) {
    const l = heap.take(), hl = heap.topKey;
    if (hl > h[l]) continue;
    for (let i = predStart[l]; i < predStart[l + 1]; i++) {
      const m = predMv[i], a = g.mvFrom[m];
      if (g.to[a] === dest) continue;
      const cand = cost[a] + g.mvCost[m] + hl;
      if (cand < h[a]) { h[a] = cand; heap.push(cand, a); }
    }
  }
  return h;
}

/** Cost-to-go from the start of every link to the start of link `target` (the first leg of a flow that must make a movement from it). */
export function costToLink(g: Graph, target: number, cost: ArrayLike<number>): Float64Array {
  const { predStart, predMv } = reverseOf(g);
  const h = new Float64Array(g.nLinks).fill(Infinity);
  const heap = new MinHeap();
  h[target] = cost[target]; heap.push(h[target], target);
  while (heap.size) {
    const l = heap.take(), hl = heap.topKey;
    if (hl > h[l]) continue;
    for (let i = predStart[l]; i < predStart[l + 1]; i++) {
      const m = predMv[i], a = g.mvFrom[m];
      if (a === target) continue;
      const cand = cost[a] + g.mvCost[m] + hl;
      if (cand < h[a]) { h[a] = cand; heap.push(cand, a); }
    }
  }
  return h;
}

/** Walk from the end of link `from` until link `target` is entered (links after `from`, `target` included), by the same rule as `walkRoute`. */
let seenMark = new Int32Array(0), seenStamp = 0;
/** A fresh visited set over link ids: `seenMark[l] === stamp` means link l is in it. */
function freshSeen(nLinks: number): number {
  if (seenMark.length < nLinks) { seenMark = new Int32Array(nLinks); seenStamp = 0; }
  if (++seenStamp === 0x7fffffff) { seenMark.fill(0); seenStamp = 1; }
  return seenStamp;
}

function walkToLink(g: Graph, h: Float64Array, from: number, target: number, route: number[], stamp: number): boolean {
  let best = from;
  for (let steps = 0; best !== target; steps++) {
    if (steps > 4000) return false;
    let nb = -1, bc = Infinity;
    for (let m = g.mvStart[best]; m < g.mvStart[best + 1]; m++) {
      const b = g.mvTo[m];
      if (!isFinite(h[b])) continue;
      const c = h[b] + g.mvCost[m];
      if (c < bc) { bc = c; nb = b; }
    }
    if (nb < 0 || seenMark[nb] === stamp) return false;
    route.push(nb); best = nb; seenMark[nb] = stamp;
  }
  return true;
}

/**
 * Shortest route on the costs of `g` and its cost-to-go table `h`: at the origin and at every node take the candidate link with the least
 * movement cost + cost-to-go. Returns the links in order, or null.
 */
function walkRoute(g: Graph, h: Float64Array, origin: number, dest: number, via?: { a: number; b: number; h1: Float64Array }, pin?: Curbs): number[] | null {
  let best = -1, bc = Infinity;
  const h0 = via ? via.h1 : h;
  if (pin?.first !== undefined) {
    if (isFinite(h0[pin.first])) best = pin.first;
  } else for (const b of g.outLinks.get(origin) ?? []) {
    if (!isFinite(h0[b])) continue;
    const c = h0[b];
    if (c < bc) { bc = c; best = b; }
  }
  if (best < 0) return null;
  const route = [best];
  const stamp = freshSeen(g.nLinks);
  seenMark[best] = stamp;
  if (via) {
    // Assumed movement: run to link a, take the movement to b, then on to the destination.
    if (!walkToLink(g, via.h1, best, via.a, route, stamp)) return null;
    if (seenMark[via.b] === stamp) return null;
    route.push(via.b); seenMark[via.b] = stamp; best = via.b;
  }
  const done = (l: number) => (pin?.last !== undefined ? l === pin.last : g.to[l] === dest);
  for (let steps = 0; !done(best); steps++) {
    if (steps > 4000) return null;
    let nb = -1;
    bc = Infinity;
    for (let m = g.mvStart[best]; m < g.mvStart[best + 1]; m++) {
      const b = g.mvTo[m];
      if (!isFinite(h[b])) continue;
      const c = h[b] + g.mvCost[m];
      if (c < bc) { bc = c; nb = b; }
    }
    if (nb < 0 || seenMark[nb] === stamp) return null;
    route.push(nb); best = nb; seenMark[nb] = stamp;
  }
  return route;
}

/** A flow's pinned first and last links: its address blocks (crates/sim/src/sim/curb.rs). */
export interface Curbs { first?: number; last?: number }

/**
 * As the simulator's `assign_curbs` (ASSUMPTION there): a car flow with a local end takes the first and last links of its noiseless free-flow route as its
 * address blocks, at each local end whose block is at least MID_BLOCK_MIN_M long between its junctions; every perceived route then starts and ends on them.
 */
export function curbsOf(g: Graph, flows: OdFlow[]): (Curbs | null)[] {
  const out = new Array<Curbs | null>(flows.length).fill(null);
  const gates = g.gates ?? new Set<number>();
  const byDest = new Map<number, number[]>();
  flows.forEach((f, k) => {
    if ((f.mode ?? 'car') !== 'car' || (gates.has(f.origin) && gates.has(f.destination))) return;
    (byDest.get(f.destination) ?? byDest.set(f.destination, []).get(f.destination)!).push(k);
  });
  for (const [d, ks] of byDest) {
    const h = costToGo(g, d, g.cost);
    for (const k of ks) {
      const r = walkRoute(g, h, flows[k].origin, d);
      if (!r) continue;
      const ok = (n: number, l: number) => !gates.has(n) && !!g.curbBlock?.[l];
      const c: Curbs = {};
      if (ok(flows[k].origin, r[0])) c.first = r[0];
      if (ok(d, r[r.length - 1])) c.last = r[r.length - 1];
      if (c.first !== undefined || c.last !== undefined) out[k] = c;
    }
  }
  return out;
}

/**
 * Stochastic capacity-restrained assignment: pass n loads every flow on `drawsPerPass` draws of perceived costs around the link costs
 * g.cost x BPR(x / capacity), where x is the running average of the pass volumes (method of successive averages [PowellSheffi1982], probit
 * loading [Sheffi1985] ch. 11.2); a flow's link shares are the fractions of all its routes that use each link. `volume` is the flow table that
 * loads the links (veh/h per flow). With iterations 1 and alpha 0 this is the free-flow assignment of drivers that choose like the simulator's.
 */
export function assignMsa(g: Graph, flows: OdFlow[], volume: ArrayLike<number>, opt: MsaOptions): MsaResult {
  const accum: Map<number, number>[] = flows.map(() => new Map());
  const feats = opt.features ?? [], fIdx = featureIndex(feats);
  const fAccum: Map<number, number>[] = flows.map(() => new Map());
  const ok = new Array<number>(flows.length).fill(0);
  const byDest = new Map<number, number[]>();
  flows.forEach((f, k) => (byDest.get(f.destination) ?? byDest.set(f.destination, []).get(f.destination)!).push(k));
  const viaLinks = [...new Set(flows.flatMap((f) => (f.via ? [f.via.a] : [])))];
  const base = Float64Array.from(g.cost, (c, l) => c + (opt.extraCost?.[l] ?? 0));
  const cost = Float64Array.from(base);
  const curbs = curbsOf(g, flows);
  const x = new Float64Array(g.nLinks);
  let rel = 1;
  for (let n = 1; n <= opt.iterations; n++) {
    const y = new Float64Array(g.nLinks);
    for (let r = 0; r < opt.drawsPerPass; r++) {
      const pg = perceivedGraph(g, cost, opt.dispersion, (n - 1) * opt.drawsPerPass + r + 1);
      const toLink = new Map<number, Float64Array>(viaLinks.map((a) => [a, costToLink(pg.g, a, pg.cost)]));
      const toLast = new Map<number, Float64Array>();
      for (const [d, ks] of byDest) {
        const h = costToGo(pg.g, d, pg.cost);
        let plain: Float64Array | null = null;
        for (const k of ks) {
          const fv = flows[k].via;
          const via = fv ? { a: fv.a, b: fv.b, h1: toLink.get(fv.a)! } : undefined;
          // A route that cannot make its movement without a loop takes the plain shortest path instead.
          const pin = curbs[k];
          let pinned: number[] | null = null;
          if (pin) {
            const he = pin.last === undefined ? h : toLast.get(pin.last) ?? toLast.set(pin.last, costToLink(pg.g, pin.last, pg.cost)).get(pin.last)!;
            pinned = walkRoute(pg.g, he, flows[k].origin, d, via, pin) ?? (via ? walkRoute(pg.g, he, flows[k].origin, d, undefined, pin) : null);
          }
          const route = pinned ?? walkRoute(pg.g, h, flows[k].origin, d, via) ?? (via ? walkRoute(pg.g, h, flows[k].origin, d) : null) ?? walkRoute(g, (plain ??= costToGo(g, d, cost)), flows[k].origin, d);
          if (!route) continue;
          ok[k]++;
          opt.onRoute?.(k, route);
          for (const l of route) { accum[k].set(l, (accum[k].get(l) ?? 0) + 1); y[l] += volume[k] / opt.drawsPerPass; }
          if (feats.length) for (const f of routeFeatures(route, feats, fIdx)) fAccum[k].set(f, (fAccum[k].get(f) ?? 0) + 1);
        }
      }
    }
    let change = 0, tot = 0;
    for (let l = 0; l < g.nLinks; l++) {
      const nx = x[l] + (y[l] - x[l]) / n;
      change += Math.abs(nx - x[l]); tot += nx;
      x[l] = nx;
    }
    rel = n === 1 ? 1 : change / Math.max(tot, 1e-9);
    for (let l = 0; l < g.nLinks; l++) cost[l] = base[l] * bprFactor(x[l], opt.capacity[l], opt.alpha, opt.beta);
  }
  return { ...toAssignment(flows, accum, ok, feats.length ? fAccum : undefined), linkVolume: x, relChange: rel, passes: opt.iterations };
}

/** Per-link volume of `v` (per flow) under an assignment. */
export function linkVolumes(a: Assignment, v: ArrayLike<number>, nLinks: number): Float64Array {
  const out = new Float64Array(nLinks);
  for (let k = 0; k < a.routable.length; k++) for (let i = a.start[k]; i < a.start[k + 1]; i++) out[a.link[i]] += v[k] * a.share[i];
  return out;
}
