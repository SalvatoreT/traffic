// Builds <area>.demand.json from the network, public counts and LODES. Node built-ins only.
// Usage: npx tsx tools/build-demand.ts [data/demand/<area>.config.json]
// Method and provenance: data/demand/README.md. Steps are tagged DATA or ASSUMPTION.
// Methods: Furness/IPF balancing of the gate-to-gate matrix; gravity seeding; LODES [LODES]; freeway-ramp demand (DATA ramp ADT, ASSUMPTION destination choice).
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { buildActiveFlows, parseActiveCounts, type AFlow } from './lib/demand-active';
import { discoverRamps, matchRampVolumes, rampCounted, type Ramp, type RampRow, type RampVolume } from './lib/demand-ramps';
import { linkMetrics, perimeterGap, perimeterLength, perimeterPos, relevanceOf, Router, routeStat, sideOf, type Rect, type Relevance, type RouteStat } from './lib/demand-audit';
import { makeProjection, pointInPolygon } from './lib/geo';
import { deadEndStreets, distToLine, unreachedDeadEnds } from './lib/dead-ends';
import { buildGraph, costToGo, treeFrom, SIM_ROUTE_PARAMS, type Graph } from './lib/assign';
import { controlDelayArray, readControlDelays, type ControlDelayFile } from './lib/control-delays';
import { seedEndAlong } from './lib/end-along-seed';
import { applySplit, buildStations, corridorOf, overusedRecords, fitPeriod, fitReport, splitStationOf, stationObservations, type FitConfig, type GatePriorConfig, type NetLinkIn, type PeriodResult, type ThroughFit, type ThroughTarget } from './lib/demand-fit';
import { resolveBlock, withoutRampShares } from './lib/share-targets';
import { derivedGroupProblems, SOURCE_CALTRANS_AADT, trainingStationsPath } from './lib/derived-targets';
import { corridorThroughCounts, membershipEvidenceMismatches, sameMembershipEvidence, staleMembershipMessage, throughTargetId } from './lib/through-membership';
import { checkManifest, freezeSplit, heldStationIds, isHeldGroup, manifestSha256, manifestText, overrideObservation, tmcObservation, withheldDigest, withheldObservations, withheldStationIds, DEFAULT_RULE, type SplitManifest, type SplitStation } from './lib/lineage';
import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import type { FitPeriodArgs } from './lib/fit-period-worker';
import type { FlowType } from './lib/fit-counts';
import { applyRecency, yearLabel, type RecencyConfig } from './lib/recency';
import { offRampLinks, splitByRamp } from './lib/ramp-choice';
import { intersectionStations, type IxConfig, type IxFile } from './lib/intersection-counts';
import { assumedMovementFlows, assumedReportLines, belowMinReport, prepareAssumedMovement, withAlternatives, type AssumedMovementCfg, type AssumedReport, type Carve } from './lib/assumed-movements';
import { annotateFlows, rampOut, resolveIntents, type IntentFlow, type ThroughIntentsCfg } from './lib/through-intents';
import { deriveRamps } from './lib/ramps';
import { estimateRampK, rampKNotes, type RampKConfig, type RampKPair } from './lib/ramp-k';
import { mergeLinkGroups, type LinkGroupConfig } from './lib/link-groups';
import { deriveApproachGroups, expandGroups, groupOfNode, groupsFile, type ApproachGroups, type ApproachGroupsCfg } from './lib/approach-groups';
import { countReportLines, countStations, linkBearing, mapMovement, nodeStreets, rawMovementCounts, tripEnds, type CountConfig, type CountFile, type CountReport, type TripEnds } from './lib/volunteer-count';
import { writeFileAtomic } from './lib/atomic';
import { countDirectionForInflow, reverseCountDirection, type CountDirection } from './lib/gate-count';

// Views (protect-calibration-evidence): `shipped` is the demand that ships, fitted on every count. `training` is the cross-validation demand: the observations of the
// frozen split's held groups (and the aggregate counts that overlap held blocks) are removed from every count-derived step, preprocessing included, and the result goes to
// `countFit.validation.demandOutput`. `--freeze-split` writes the split manifest from structure and stops. `--out-root DIR` redirects every output file under DIR.
const cliArgs = process.argv.slice(2);
// A simulator binary: run from TRAFFIC_SIM_BIN_DIR when the caller built it already (tools/membership-loop.ts), else through cargo, which builds it first.
const simBin = (name: string, args: string[], opt: { input?: string; maxBuffer?: number } = {}): string => (process.env.TRAFFIC_SIM_BIN_DIR
  ? execFileSync(join(process.env.TRAFFIC_SIM_BIN_DIR, name), args, { ...opt, encoding: 'utf8' })
  : execFileSync('cargo', ['run', '--quiet', '--release', '--bin', name, ...(args.length ? ['--', ...args] : [])], { ...opt, encoding: 'utf8' }));
const sha = (path: string): string | null => (existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null);
const cliOpt = (k: string) => { const i = cliArgs.indexOf(k); return i >= 0 ? cliArgs[i + 1] : undefined; };
const cfgPath = cliArgs.find((a, i) => !a.startsWith('--') && !['--view', '--split', '--out-root'].includes(cliArgs[i - 1] ?? '')) ?? 'data/demand/rockridge.config.json';
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const view = (cliOpt('--view') ?? 'shipped') as 'shipped' | 'training';
if (view !== 'shipped' && view !== 'training') { console.error(`--view must be shipped or training, not ${view}`); process.exit(2); }
const freezeOnly = cliArgs.includes('--freeze-split');
const training = view === 'training';
const outRoot = cliOpt('--out-root');
const outPath = (p: string) => (outRoot ? join(outRoot, p) : p);
const writeOut = (p: string, text: string) => { mkdirSync(dirname(outPath(p)), { recursive: true }); writeFileAtomic(outPath(p), text); };
const splitFile: string = cliOpt('--split') ?? cfg.countFit?.validation?.splitFile ?? `data/demand/${cfg.area}.split.json`;
let manifest: SplitManifest | null = null;
let manifestHash: string | null = null;
if (cfg.countFit?.enabled && cfg.countFit.validation?.enabled && !freezeOnly) {
  if (!existsSync(splitFile)) { console.error(`No split manifest at ${splitFile}. The validation split is frozen before any count-derived step: run \`npx tsx tools/build-demand.ts --freeze-split\` and commit the file.`); process.exit(1); }
  const text = readFileSync(splitFile, 'utf8');
  manifest = JSON.parse(text) as SplitManifest;
  manifestHash = manifestSha256(text);
}
if (training && !manifest) { console.error('--view training needs countFit.validation.enabled and a split manifest'); process.exit(1); }
const withheldObs: Set<string> = training ? withheldObservations(manifest!) : new Set();
const withheldSt: Set<string> = training ? withheldStationIds(manifest!) : new Set();

interface Node { id: number; x: number; y: number; gate: boolean; canEnter?: boolean; canExit?: boolean; inStudyArea: boolean }
interface Link { id: number; from: number; to: number; name: string; class: string; length: number; lanes?: number; speedLimit?: number; geometry?: [number, number][]; fromBearing?: number; toBearing?: number; inStudyArea: boolean; bikeLane?: boolean; bikeRoute?: boolean; humps?: number[]; stopAtEnd?: boolean }
interface Network { id: string; origin: { lon: number; lat: number }; studyArea: [number, number][]; nodes: (Node & { control: string })[]; links: Link[]; turnBans?: { from: number; to: number; periods?: string[] }[] }
// `mode` is absent on car flows (default car). Pedestrian and bicycle flows are persons per hour in the same field.
interface FlowVia { a: number; b: number; maxDetour?: number; alternatives?: { a: number; b: number }[]; then?: FlowVia }
const viaWire = (via: FlowVia): object => ({ from: via.a, to: via.b, ...(via.maxDetour !== undefined ? { maxDetour: via.maxDetour } : {}), ...(via.alternatives?.length ? { alternatives: via.alternatives.map((x) => ({ from: x.a, to: x.b })) } : {}), ...(via.then ? { then: viaWire(via.then) } : {}) });
const viaOut = (f: Flow) => { if (!f.via) return f; const { via, ...r } = f; return { ...r, via: viaWire(via) }; };
interface Flow { origin: number; destination: number; vehPerHour: number; mode?: 'car' | 'bicycle' | 'pedestrian'; via?: FlowVia }

const missing = [cfg.network, cfg.raw.lodes, cfg.raw.caltrans, cfg.raw.caltransRamps, cfg.raw.oaklandTmc].filter((f: string) => !existsSync(f));
if (missing.length) {
  console.error(`Missing input files:\n  ${missing.join('\n  ')}\nRaw demand data: run \`npx tsx tools/fetch-demand.ts\` (or \`npm run data:pull\`); network: run tools/import-osm.ts.`);
  process.exit(1);
}
const net: Network = JSON.parse(readFileSync(cfg.network, 'utf8'));
const periodIds: string[] = cfg.periods.map((p: { id: string }) => p.id);
// Measured control delay per approach (round 44): the file of this view, used only when its network, view and simulator match this build; a file that does not match is reported, never used silently.
const cdCfg = cfg.countFit?.enabled ? cfg.countFit.assignment?.controlDelays as { file: string; trainingFile: string } | undefined : undefined;
const cdPath = cdCfg ? (training ? cdCfg.trainingFile : cdCfg.file) : undefined;
const cdLoad = readControlDelays(cdPath, { area: cfg.area, view, network: createHash('sha256').update(readFileSync(cfg.network)).digest('hex'), simulator: cdPath && existsSync(cdPath) ? simBin('fingerprint', []).trim() : '' });
if (cdLoad.used === false && cdLoad.reason) console.warn(`control delays: ${cdLoad.reason}`);
const controlDelays: ControlDelayFile | undefined = cdLoad.used ? cdLoad.file : undefined;
const lastPeriod = 'pm_peak';

const M_LAT = 110540;
const mLon = (lat: number) => 111320 * Math.cos((lat * Math.PI) / 180);
const toXY = (lat: number, lon: number): [number, number] => [(lon - net.origin.lon) * mLon(net.origin.lat), (lat - net.origin.lat) * M_LAT];

// Study-area center (metres) from the polygon, else mean of in-area nodes.
const poly = net.studyArea?.map(([lon, lat]) => toXY(lat, lon)) ?? [];
const center: [number, number] = poly.length
  ? [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length]
  : (() => { const n = net.nodes.filter((q) => q.inStudyArea); return [n.reduce((s, q) => s + q.x, 0) / n.length, n.reduce((s, q) => s + q.y, 0) / n.length] as [number, number]; })();
const bearing = (x: number, y: number, cx = center[0], cy = center[1]) => ((Math.atan2(x - cx, y - cy) * 180) / Math.PI + 360) % 360;
const angDiff = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const SECTORS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const sectorOf = (deg: number) => SECTORS[Math.round(deg / 45) % 8];
const legOf = (deg: number) => ['N', 'E', 'S', 'W'][Math.round(deg / 90) % 4];

// ---------- node/link indexing ----------
const incident = new Map<number, Link[]>();
for (const l of net.links) for (const n of [l.from, l.to]) (incident.get(n) ?? incident.set(n, []).get(n)!).push(l);
const classRank: Record<string, number> = { motorway: 6, primary: 5, secondary: 4, tertiary: 3, residential: 2, service: 1 };

function streetKey(name: string): string | null {
  const n = (name ?? '').toLowerCase();
  for (const [key, pats] of Object.entries<string[]>(cfg.streetMatch)) if (key[0] !== '_' && pats.some((p) => n.includes(p))) return key;
  return null;
}

// ---------- DATA: Oakland turning-movement counts (one entry per counted intersection) ----------
interface LegVol { entering: number; leaving: number; files: number }
interface Count { id: string; /** Mean of the count years read from the file names (the OakDOT files carry the year as a name prefix). */ year: number | null; legs: Record<string, LegVol>; files: string[]; peakHours: string[]; x: number; y: number; legStreets: Record<string, string>; maxLegDistM: number }
function readTmc(sc: { source: string; filePattern: string | string[]; intersection: { lat: number; lon: number }; legStreets: Record<string, string>; maxLegDistM?: number }): Count | null {
  const dir = cfg.raw[sc?.source];
  if (!sc || !dir || !existsSync(dir)) return null;
  const pats = Array.isArray(sc.filePattern) ? sc.filePattern : [sc.filePattern];
  const files = readdirSync(dir).filter((f) => pats.some((p) => f.includes(p)) && f.endsWith('.csv'));
  const legs: Record<string, LegVol> = {};
  const map: Record<string, [string, string]> = { N: ['SBEntering', 'NBLeaving'], S: ['NBEntering', 'SBLeaving'], E: ['WBEntering', 'EBLeaving'], W: ['EBEntering', 'WBLeaving'] };
  const peakHours: string[] = [];
  for (const f of files) {
    const lines = readFileSync(join(dir, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/);
    const i = lines.findIndex((l) => /^PEAK-HOUR VOLUMES,*$/.test(l.trim()));
    if (i < 0) continue;
    const h = lines[i + 1].split(',');
    const v = lines[i + 2].split(',');
    const get = (k: string) => +v[h.indexOf(k)];
    const ph = lines.find((l) => l.startsWith('PEAK HOUR START'))?.split(',')[1];
    if (ph) peakHours.push(`${f}: ${ph}`);
    for (const [leg, [inK, outK]] of Object.entries(map)) {
      const r = (legs[leg] ??= { entering: 0, leaving: 0, files: 0 });
      r.entering += get(inK); r.leaving += get(outK); r.files++;
    }
  }
  for (const r of Object.values(legs)) { r.entering /= r.files; r.leaving /= r.files; }
  const [x, y] = toXY(sc.intersection.lat, sc.intersection.lon);
  const yrs = files.map((f) => /^(20\d\d)/.exec(f)?.[1]).filter((y): y is string => !!y).map(Number);
  return Object.keys(legs).length ? { id: pats[0], year: yrs.length === files.length && yrs.length ? yrs.reduce((a, b) => a + b, 0) / yrs.length : null, legs, files, peakHours, x, y, legStreets: sc.legStreets, maxLegDistM: sc.maxLegDistM ?? 2500 } : null;
}
const tmcs: Count[] = (cfg.streetCounts ?? []).map(readTmc).filter((c: Count | null): c is Count => c !== null);
if (training) for (const c of tmcs) for (const leg of Object.keys(c.legs)) if (withheldObs.has(tmcObservation(c.id, leg))) delete c.legs[leg];
// The first count (Telegraph Ave & Alcatraz Ave) is also the pedestrian and bicycle scaling point.
const tmc = tmcs[0] ?? null;
const [tx, ty] = tmc ? [tmc.x, tmc.y] : [0, 0];

// ---------- gates: peak targets per period ----------
interface Gate { id: number; /** Straight-line distance (m) from the gate to where its count was taken; null for a class default. */ countDistM?: number | null; /** Source record of the count and this gate's share of it per direction (see demand-fit.ts, dedupeStations). */ record?: string; inflowDirection?: CountDirection; shareIn?: number; shareOut?: number; street: string | null; cls: string; deg: number; source: string; /** Count year of the source (mean of the count years), null when unknown. */ year: number | null; sourceId: string; kind: 'DATA' | 'DATA(adt)' | 'ASSUMPTION'; adt: number | null; pmIn: number; pmOut: number; inT: Record<string, number>; outT: Record<string, number>; locIn: Record<string, number>; locOut: Record<string, number> }
const gates: Gate[] = [];
const pf = cfg.periodFactors;
const pct = (a: number, b: number) => `${((100 * a) / (b || 1)).toFixed(0)}%`;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// ---------- freeway topology (generic: freeway-class links, ramps = surface nodes touched by them) ----------
const { ramps, freewayGates: freewayIds } = discoverRamps(net.nodes, net.links, new Set<string>(cfg.freewayClasses ?? []));
const nodeById = new Map(net.nodes.map((n) => [n.id, n]));
// Approach groups (round 21): where through cars come from and go to. Config: `approachGroups` of the area file; written beside the stations file for the calibrate report.
const areaCfg = existsSync(`data/areas/${cfg.area}.json`) ? JSON.parse(readFileSync(`data/areas/${cfg.area}.json`, 'utf8')) : null;
const groups: ApproachGroups | null = areaCfg?.approachGroups ? deriveApproachGroups(net.nodes, net.links, areaCfg.approachGroups as ApproachGroupsCfg) : null;
if (groups && cfg.groupsOutput && !training) writeOut(cfg.groupsOutput, JSON.stringify(groupsFile(cfg.area, groups)));
const legGroups = new Map<string, Record<CountDirection, number>>();
// Origins must be enterable gates (canEnter), destinations exitable (canExit); falls back to link topology.
const caps = (id: number) => {
  const ls = incident.get(id) ?? [];
  const n = nodeById.get(id)!;
  return { canIn: n.canEnter ?? ls.some((l) => l.from === id), canOut: n.canExit ?? ls.some((l) => l.to === id) };
};
// Node-level forward reachability (ignores turn restrictions; the sim reports any residual unroutable trips).
const outAdj = new Map<number, number[]>();
for (const l of net.links) (outAdj.get(l.from) ?? outAdj.set(l.from, []).get(l.from)!).push(l.to);
const reachCache = new Map<number, Set<number>>();
const reachFrom = (o: number) => {
  let r = reachCache.get(o);
  if (!r) {
    r = new Set([o]);
    const st = [o];
    while (st.length) for (const v of outAdj.get(st.pop()!) ?? []) if (!r.has(v)) (r.add(v), st.push(v));
    reachCache.set(o, r);
  }
  return r;
};
const routable = (o: number, d: number) => o !== d && reachFrom(o).has(d);
// One-way gate pairing: an enter-only gate and an exit-only gate within PAIR_M metres that share a street name.
const PAIR_M = 250;
const linkNames = (id: number) => new Set((incident.get(id) ?? []).filter((l) => l.name && l.class !== 'motorway').map((l) => l.name.toLowerCase()));
function hasGatePartner(n: Node, nIsIn: boolean): boolean {
  const names = linkNames(n.id);
  return net.nodes.some((q) => {
    if (!q.gate || q.id === n.id || freewayIds.has(q.id)) return false;
    const c = caps(q.id);
    if (c.canIn && c.canOut) return false;
    if (nIsIn ? !c.canOut : !c.canIn) return false;
    if (Math.hypot(q.x - n.x, q.y - n.y) > PAIR_M) return false;
    return [...linkNames(q.id)].some((nm) => names.has(nm));
  });
}
// Gates on the same street within PAIR_M of each other: two-way gates count one each, an enter-only/exit-only pair counts one.
function streetGroupSize(n: Node): number {
  const names = linkNames(n.id);
  if (!names.size) return 1;
  let both = 0, ins = 0, outs = 0;
  for (const q of surfaceGates) {
    if (Math.hypot(q.x - n.x, q.y - n.y) > PAIR_M || ![...linkNames(q.id)].some((nm) => names.has(nm))) continue;
    const c = caps(q.id);
    if (c.canIn && c.canOut) both++; else if (c.canIn) ins++; else outs++;
  }
  return Math.max(1, both + Math.max(ins, outs));
}
// DATA assignment: a gate takes the leg volume of the nearest counted intersection whose leg street and compass direction match the gate's street and bearing.
function countFor(n: Node, street: string | null): { c: Count; leg: string; inflow: CountDirection } | null {
  if (!street) return null;
  const { canIn, canOut } = caps(n.id);
  const inboundBearings: number[] = [];
  for (const l of incident.get(n.id) ?? []) {
    if (streetKey(l.name) !== street) continue;
    if (l.from === n.id && canIn) inboundBearings.push(l.fromBearing ?? linkBearing(l, nodeById));
    if (l.to === n.id && canOut) inboundBearings.push((l.toBearing ?? linkBearing(l, nodeById)) + 180);
  }
  let best: { c: Count; leg: string; inflow: CountDirection; d: number } | null = null;
  for (const c of tmcs) {
    const leg = legOf(bearing(n.x, n.y, c.x, c.y));
    const d = Math.hypot(n.x - c.x, n.y - c.y);
    if (c.legStreets[leg] !== street || !c.legs[leg] || d > c.maxLegDistM || (best && d >= best.d)) continue;
    const inflow = countDirectionForInflow(leg, inboundBearings);
    if (inflow) best = { c, leg, d, inflow };
  }
  return best;
}
const surfaceGates = net.nodes.filter((q) => q.gate && !freewayIds.has(q.id));
const proj = makeProjection(net.origin.lon, net.origin.lat);
const rect: Rect = (() => { const [a, b] = proj.fwd(cfg.bbox[0], cfg.bbox[1]), [c, d] = proj.fwd(cfg.bbox[2], cfg.bbox[3]); return { minX: a, minY: b, maxX: c, maxY: d }; })();
const polyP = net.studyArea.map(([lon, lat]) => proj.fwd(lon, lat));
const router = new Router(net.links);
const lmet = linkMetrics(net.links, nodeById, polyP, rect);
const NEAR_M: number = cfg.audit?.nearM ?? 400;
const cordon = cfg.cordon ?? { signalizedVehPerHourPerLane: 837, freewayVehPerHourPerLane: 2184 };
const laneSum = (id: number, dir: 'from' | 'to') => (incident.get(id) ?? []).filter((l) => l[dir] === id).reduce((a, l) => a + (l.lanes ?? 1), 0);
const perimTotal = perimeterLength(rect);
const statCache = new Map<number, RouteStat | null>();
const statOf = (o: number, d: number): RouteStat | null => {
  const k = o * 100003 + d;
  if (statCache.has(k)) return statCache.get(k)!;
  const r = router.route(o, d);
  const v = r ? routeStat(r, lmet) : null;
  statCache.set(k, v);
  return v;
};

const gateStreet = (n: Node) => (incident.get(n.id) ?? []).map((l) => streetKey(l.name)).find(Boolean) ?? null;
const gateClass = (n: Node) => (incident.get(n.id) ?? []).reduce((a, l) => (classRank[l.class] > (classRank[a] ?? 0) ? l.class : a), '') || 'residential';
const nearestOverride = (n: Node, street: string | null) => {
  const cands = (cfg.adtOverrides ?? []).filter((o: { street: string }) => o.street === street);
  const dOf = (o: { lat?: number; lon?: number }) => (o.lat === undefined ? 0 : Math.hypot(...(toXY(o.lat, o.lon!).map((v, i) => v - (i ? n.y : n.x)) as [number, number])));
  const best = cands.sort((a: object, b: object) => dOf(a) - dOf(b))[0] as { adt: number; factor?: number; source: string; year?: number } | undefined;
  // Training view: a gate whose nearest record is withheld takes the class default (ASSUMPTION) instead of another gate's record, which would use that record twice.
  return best && withheldObs.has(overrideObservation(best.source)) ? undefined : best;
};
// Class-default ADT (step 4 of the fifth-round calibration): the median ADT of the counted streets of that class when at least `minStreets` exist (DATA-derived), else the documented value.
// A counted street's ADT is its count-based two-way volume: a TMC leg's peak-hour entering + leaving volume divided by K, or the Caltrans station ADT (times its factor).
const classAdt: Record<string, number> = { ...cfg.classDefaultAdt };
const classAdtLog: string[] = [];
if (cfg.classDefaultFromCounts) {
  const byClass = new Map<string, Map<string, Map<string, number>>>();
  for (const n of surfaceGates) {
    const street = gateStreet(n);
    if (!street) continue;
    const cls = gateClass(n), hit = countFor(n, street), ov = hit ? undefined : nearestOverride(n, street);
    const src = hit ? `${hit.c.id}|${hit.leg}` : ov ? `ov|${ov.source}` : null;
    const adt = hit ? (hit.c.legs[hit.leg].entering + hit.c.legs[hit.leg].leaving) / cfg.kFactor : ov ? ov.adt * (ov.factor ?? 1) : null;
    if (src === null || adt === null) continue;
    const streets = byClass.get(cls) ?? byClass.set(cls, new Map()).get(cls)!;
    (streets.get(street) ?? streets.set(street, new Map()).get(street)!).set(src, adt);
  }
  const median = (v: number[]) => { const a = [...v].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  for (const cls of Object.keys(cfg.classDefaultAdt)) {
    if (cls[0] === '_') continue;
    const streets = [...(byClass.get(cls) ?? new Map<string, Map<string, number>>())].map(([st, m]) => [st, [...m.values()].reduce((a, b) => a + b, 0) / m.size] as [string, number]);
    if (streets.length >= cfg.classDefaultFromCounts.minStreets) {
      classAdt[cls] = Math.round(median(streets.map((q) => q[1])) / 100) * 100;
      classAdtLog.push(`${cls}: median of ${streets.length} counted streets (${streets.map(([st, v]) => `${st} ${Math.round(v)}`).join(', ')}) = ${classAdt[cls]} (documented ${cfg.classDefaultAdt[cls]})`);
    } else classAdtLog.push(`${cls}: ${streets.length} counted street(s)${streets.length ? ` (${streets.map(([st, v]) => `${st} ${Math.round(v)}`).join(', ')})` : ''}, fewer than ${cfg.classDefaultFromCounts.minStreets}, documented ${cfg.classDefaultAdt[cls]} kept`);
  }
}
for (const n of surfaceGates) {
  const hit = countFor(n, gateStreet(n));
  if (hit) {
    const k = `${hit.c.id}|${hit.leg}`, c = caps(n.id), r = legGroups.get(k) ?? { entering: 0, leaving: 0 };
    if (c.canIn) r[hit.inflow]++;
    if (c.canOut) r[reverseCountDirection(hit.inflow)]++;
    legGroups.set(k, r);
  }
}
for (const n of surfaceGates) {
  const links = incident.get(n.id) ?? [];
  const street = gateStreet(n);
  const cls = gateClass(n);
  const { canIn, canOut } = caps(n.id);
  let pmIn: number, pmOut: number, kind: Gate['kind'], source: string, adt: number | null = null, year: number | null = null, sourceId = 'assumption';
  let record: string | undefined, inflowDirection: CountDirection | undefined, shareIn = 1, shareOut = 1, countDistM: number | null = null;
  const hit = countFor(n, street);
  if (hit) {
    const grp = legGroups.get(`${hit.c.id}|${hit.leg}`)!;
    inflowDirection = hit.inflow;
    const outflow = reverseCountDirection(hit.inflow);
    shareIn = canIn ? 1 / grp[hit.inflow] : 0;
    shareOut = canOut ? 1 / grp[outflow] : 0;
    pmIn = hit.c.legs[hit.leg][hit.inflow] * shareIn;
    pmOut = hit.c.legs[hit.leg][outflow] * shareOut;
    kind = 'DATA'; year = hit.c.year; sourceId = 'oakland-tmc';
    record = `tmc ${hit.c.id}|${hit.leg}`;
    countDistM = Math.hypot(n.x - hit.c.x, n.y - hit.c.y);
    source = `Oakland TMC ${hit.c.id} ${hit.leg}-leg avg of ${hit.c.legs[hit.leg].files} counts, ${Math.round(Math.hypot(n.x - hit.c.x, n.y - hit.c.y))} m away, shared by ${Math.max(grp.entering, grp.leaving)} gate node(s)`;
  } else {
    const ov = nearestOverride(n, street);
    if (ov) { const o = ov as { lat?: number; lon?: number }; countDistM = o.lat === undefined ? null : Math.hypot(toXY(o.lat, o.lon!)[0] - n.x, toXY(o.lat, o.lon!)[1] - n.y); adt = ov.adt * (ov.factor ?? 1); kind = 'DATA(adt)'; year = ov.year ?? null; sourceId = SOURCE_CALTRANS_AADT; source = `Caltrans AADT: ${ov.source}`; record = `ov ${ov.source}`; shareIn = shareOut = 1 / streetGroupSize(n); }
    else { adt = classAdt[cls] ?? classAdt.residential; kind = 'ASSUMPTION'; source = `class default (${cls})`; }
    const pk = adt! * cfg.kFactor;
    // A two-way street can appear as a pair of one-way gate nodes (one enter-only, one exit-only, same street,
    // close together). BUGFIX: each of the pair takes its directional share of the street volume, not all of it.
    // A one-way gate with no partner (genuinely one-way street) carries the whole volume in its direction.
    const paired = !(canIn && canOut) && hasGatePartner(n, canIn);
    // Several gates of one street close together (a street split into two ways at the extract edge) share the street volume.
    const pkn = pk / streetGroupSize(n);
    const share = pf[lastPeriod].inboundShare;
    pmIn = canIn ? (canOut ? pkn * share : paired ? pkn * share : pkn) : 0;
    pmOut = canOut ? (canIn ? pkn - pmIn : paired ? pkn * (1 - share) : pkn) : 0;
  }
  const g: Gate = { id: n.id, countDistM, record, inflowDirection, shareIn, shareOut, street, cls, deg: bearing(n.x, n.y), source, year, sourceId, kind, adt, pmIn, pmOut, inT: {}, outT: {}, locIn: {}, locOut: {} };
  const sPm = pmIn / (pmIn + pmOut || 1);
  for (const p of periodIds) {
    const tot = (pmIn + pmOut) * pf[p].volume;
    const s = p === lastPeriod ? sPm : canIn && canOut ? clamp(sPm + (pf[p].inboundShare - pf[lastPeriod].inboundShare), 0.2, 0.8) : canIn ? 1 : 0;
    g.inT[p] = tot * s; g.outT[p] = tot * (1 - s);
  }
  gates.push(g);
}
if (!gates.length) { console.error('Network has no gate nodes'); process.exit(1); }

// ---------- freeway gates: ramp volumes (DATA: Caltrans ramp ADT; peak-hour factors ASSUMPTION) ----------
const rampRows: RampRow[] = JSON.parse(readFileSync(cfg.raw.caltransRamps, 'utf8')).rows;
const rc = cfg.ramps;
const rampVol = matchRampVolumes(ramps, rampRows, cfg.streetMatch, streetKey, rc.defaultAdt, 'Caltrans ramp ADT', (rc.aliases ?? []).map((a: { lat?: number; lon?: number }) => ({ ...a, at: a.lat === undefined ? undefined : toXY(a.lat, a.lon!) })), rc.excludeRows ?? [], (id) => [nodeById.get(id)!.x, nodeById.get(id)!.y]);
if (training) for (const r of ramps) { const v = rampVol.get(r)!; if (v.rows?.some((o) => withheldObs.has(o))) rampVol.set(r, { ...v, adt: rc.defaultAdt, kind: 'ASSUMPTION', year: null, rows: undefined, source: `withheld in the training view; default ADT ${rc.defaultAdt}` }); }
// Peak-hour factor of ramp ADT: the assumed rc.kFactor, or (countFit.rampK, off by default) the ratio of counted peak hours to ADT over the ramps this view may see.
// A counted ramp leg that the training view withholds is not used, and neither is a ramp whose ADT row is withheld.
const rampKCfg = cfg.countFit?.rampK as RampKConfig | undefined;
const rampKNoteLines: string[] = [];
let rampK: number = rc.kFactor;
if (rampKCfg && cfg.intersectionCounts?.enabled) {
  const icfg = cfg.intersectionCounts as IxConfig;
  const pmF = pf[icfg.periods.pm]?.volume, midF = icfg.periods.midday ? pf[icfg.periods.midday]?.volume : undefined;
  const legs = intersectionStations(JSON.parse(readFileSync(icfg.file, 'utf8')) as IxFile, net as never, { ...icfg, freewayClass: (cfg.freewayClasses ?? ['motorway'])[0] }, toXY, pmF && midF ? midF / pmF : null);
  const fwc = new Set<string>(cfg.freewayClasses ?? ['motorway']);
  const pairs: RampKPair[] = [];
  for (const q of legs.stations) {
    if (!q.rampLinks || withheldSt.has(q.id) || !((q.target[icfg.periods.pm] ?? 0) > 0)) continue;
    const r = ramps.find((x) => { const own = (net.links as { from: number; to: number; class: string }[]).map((l, i) => ({ l, i })).filter(({ l }) => fwc.has(l.class) && (x.kind === 'off' ? l.to : l.from) === x.surface).map(({ i }) => i); return own.length === q.rampLinks!.length && own.every((i) => q.rampLinks!.includes(i)); });
    const v = r ? rampVol.get(r) : undefined;
    if (!r || !v || !rampCounted(v.kind) || !v.adtByRow) { rampKNoteLines.push(`ramp K skipped: ${q.label}: no ramp with a published ADT row matches the counted leg`); continue; }
    pairs.push({ ramp: `${r.kind}-ramp at node ${r.surface} (${r.streets.join(' / ') || 'unnamed'})`, count: q.target[icfg.periods.pm], countYear: q.year ?? null, adtByRow: v.adtByRow, sharedBy: v.sharedBy ?? 1, station: q.id });
  }
  const est = estimateRampK(pairs, rampKCfg);
  rampK = est.k;
  rampKNoteLines.push(...rampKNotes(est, rampKCfg, view, rc.kFactor));
  console.log(rampKNoteLines.join('\n'));
}
const rampVeh = (r: Ramp, p: string) => (rampVol.get(r)!.adt * rampK * pf[p].volume) / r.gates.length;
const offRamps = offRampLinks(ramps.filter((r) => r.kind === 'off').map((r) => r.surface), net.links as never, new Set<string>(cfg.freewayClasses ?? []));
interface FwGate { id: number; deg: number; inT: Record<string, number>; outT: Record<string, number> }
const fwGates: FwGate[] = [...freewayIds].map((id) => {
  const n = nodeById.get(id)!;
  const f: FwGate = { id, deg: bearing(n.x, n.y), inT: {}, outT: {} };
  for (const p of periodIds) {
    f.inT[p] = ramps.filter((r) => r.kind === 'off' && r.gates.includes(id)).reduce((a, r) => a + rampVeh(r, p), 0);
    f.outT[p] = ramps.filter((r) => r.kind === 'on' && r.gates.includes(id)).reduce((a, r) => a + rampVeh(r, p), 0);
  }
  return f;
});
const gateName = (id: number) => (incident.get(id) ?? []).find((l) => l.name && l.class !== 'motorway')?.name || '(unnamed)';

// ---------- LODES blocks -> local origin/destination nodes ----------
const lodes = existsSync(cfg.raw.lodes) ? JSON.parse(readFileSync(cfg.raw.lodes, 'utf8')) : null;
// Blocks anywhere in the model area map to the nearest non-gate node on a residential street (the whole network, not only the study area).
const resNodes = net.nodes.filter((n) => !n.gate && (incident.get(n.id) ?? []).some((l) => l.class === 'residential'));
const candNodes = resNodes.length ? resNodes : net.nodes.filter((n) => !n.gate && (incident.get(n.id) ?? []).every((l) => l.class !== 'motorway'));
const nearestIn = (pool: typeof candNodes, x: number, y: number) => { let b = pool[0], bd = Infinity; for (const n of pool) { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; b = n; } } return b; };

interface LocalBlock { node: number; x: number; y: number; res: number; jobs: number; outSectors: Record<string, number>; inSectors: Record<string, number> }
const localNodes = new Map<number, LocalBlock>();
const deadEndNotes: string[] = [];
const lo = cfg.local;
// Resident volunteer count (data/demand/README.md): measured volumes on the interior streets. Read here because the trip ends it implies also scale the local trip rates.
const vc = cfg.volunteerCount as (CountConfig & { enabled: boolean; periods: { am: string; pm: string; midday?: string } }) | undefined;
const countFile: CountFile | null = vc?.enabled ? JSON.parse(readFileSync(vc.file, 'utf8')) : null;
const countRes = countFile ? countStations(countFile, net as never, vc!, vc!.periods, Object.fromEntries(periodIds.map((p) => [p, cfg.periodFactors[p].volume])), training ? withheldSt : undefined) : null;
const countFull = training ? null : countRes;
const countEnds: Record<string, TripEnds> | null = countRes ? tripEnds(countRes, net as never, vc!.periods, vc) : null;
/** Multiplier on the trip rates of blocks inside the study area, per period and side (origins / destinations); filled in the period loop from the count-implied trip ends. */
const localScale: Record<string, { o: number; d: number; rawO: number; rawD: number; targetO: number; targetD: number }> = {};
if (lodes) {
  const byBlock = new Map<string, { out: Record<string, number>; in: Record<string, number> }>();
  for (const e of lodes.external) {
    const r = byBlock.get(e.block) ?? byBlock.set(e.block, { out: {}, in: {} }).get(e.block)!;
    const m = e.dir === 'out' ? r.out : r.in;
    m[e.sector] = (m[e.sector] ?? 0) + e.n;
  }
  // A model extent (area config `extent`) also cuts the blocks: one outside the polygon lies beyond the gates, so its trips arrive through them.
  const extPoly: [number, number][] | null = areaCfg?.extent?.polygon?.length ? areaCfg.extent.polygon.map(([lon, lat]: [number, number]) => toXY(lat, lon)) : null;
  const extR: number = lo.spreadRadiusM || 150;
  const inExtent = (b: { lat: number; lon: number }) => {
    if (!areaCfg?.extent) return true;
    const [x, y] = toXY(b.lat, b.lon);
    if (extPoly) return pointInPolygon([x, y], extPoly);
    return candNodes.some((n) => Math.hypot(n.x - x, n.y - y) <= extR);
  };
  const inBbox = (b: { lat: number; lon: number }) => b.lon >= cfg.bbox[0] && b.lon <= cfg.bbox[2] && b.lat >= cfg.bbox[1] && b.lat <= cfg.bbox[3] && inExtent(b);
  const R = lo.spreadRadiusM ?? 0;
  const sides = !!(lo.sideRule && poly.length);
  // Round 58 (`local.deadEndFrontage`, absent before): the closed end of a residential cul-de-sac that no block centroid reaches within the spread radius
  // also takes every block whose centroid lies within that radius of its street. The land along a cul-de-sac reaches the network only through it,
  // and the importer drops the driveways and parking aisles that join it, so without this the street carries no car (ASSUMPTION, no reference).
  const deadEnds = lo.deadEndFrontage && R > 0
    ? unreachedDeadEnds(deadEndStreets(net.nodes as never, net.links as never), lodes.blocks.filter((b: { resWorkers: number; jobs: number; lat: number; lon: number }) => (b.resWorkers || b.jobs) && inBbox(b)).map((b: { lat: number; lon: number }) => { const [x, y] = toXY(b.lat, b.lon); return { x, y, inside: sides && pointInPolygon([x, y], poly) }; }), R, sides)
    : [];
  const deadEndUse = new Map<number, { blocks: number; res: number; jobs: number }>();
  for (const b of lodes.blocks) {
    if ((!b.resWorkers && !b.jobs) || !inBbox(b)) continue; // blocks outside the model area (the raw file was cut for a larger one) would map to the nearest edge node
    const [x, y] = toXY(b.lat, b.lon);
    // A census block loads the network at every node on a residential street within `local.spreadRadiusM` of its centroid, in equal parts,
    // and at the nearest one when none is that close: a block has frontage on all the streets around it, not on one corner.
    // `sideRule`: a block loads only nodes on its own side of the study-area boundary (inside means the polygon or a boundary street), so
    // blocks across Alcatraz Ave or Telegraph Ave do not load the boundary corners and do not look like study-area trip ends.
    const sameSide = lo.sideRule && poly.length ? candNodes.filter((n) => n.inStudyArea === pointInPolygon([x, y], poly)) : candNodes;
    const pool = sameSide.length ? sameSide : candNodes;
    const near = R > 0 ? pool.filter((n) => Math.hypot(n.x - x, n.y - y) <= R) : [];
    const ends = new Set(deadEnds.filter((d) => distToLine([x, y], d.line) <= R).map((d) => d.node.id));
    const extra = ends.size ? pool.filter((n) => ends.has(n.id) && !near.includes(n)) : [];
    const targets = near.length || extra.length ? [...near, ...extra] : [nearestIn(pool, x, y)];
    for (const n of extra) { const u = deadEndUse.get(n.id) ?? deadEndUse.set(n.id, { blocks: 0, res: 0, jobs: 0 }).get(n.id)!; u.blocks++; u.res += b.resWorkers / targets.length; u.jobs += b.jobs / targets.length; }
    const ex = byBlock.get(b.id);
    for (const nd of targets) {
      const agg = localNodes.get(nd.id) ?? localNodes.set(nd.id, { node: nd.id, x: nd.x, y: nd.y, res: 0, jobs: 0, outSectors: {}, inSectors: {} }).get(nd.id)!;
      agg.res += b.resWorkers / targets.length; agg.jobs += b.jobs / targets.length;
      for (const [s, n] of Object.entries(ex?.out ?? {})) agg.outSectors[s] = (agg.outSectors[s] ?? 0) + (n as number) / targets.length;
      for (const [s, n] of Object.entries(ex?.in ?? {})) agg.inSectors[s] = (agg.inSectors[s] ?? 0) + (n as number) / targets.length;
    }
  }
  if (lo.deadEndFrontage) deadEndNotes.push(`cul-de-sac ends (ASSUMPTION, round 58): ${deadEnds.length} residential dead ends lie beyond ${R} m of every block centroid; ${deadEndUse.size} take blocks whose centroid is within ${R} m of their street${[...deadEndUse].map(([id, u]) => `; node ${id}: ${u.blocks} blocks, ${u.res.toFixed(1)} resident workers, ${u.jobs.toFixed(1)} jobs`).join('')}`);
}

// Sector -> gate weights: angular proximity (sigma 45 deg) x gate capacity target.
const sectorDeg: Record<string, number> = Object.fromEntries(SECTORS.map((s, i) => [s, i * 45]));
function gateWeights(sector: string, p: string, dir: 'in' | 'out') {
  const w = gates.map((g) => Math.exp(-((angDiff(g.deg, sectorDeg[sector]) / 45) ** 2)) * (dir === 'in' ? g.inT[p] : g.outT[p]));
  const s = w.reduce((a, b) => a + b, 0) || 1;
  return w.map((v) => v / s);
}

// ---------- per period ----------
const outPeriods: { id: string; label: string; flows: Flow[] }[] = [];
// Ramp access time: seconds (the router's generalized cost) from a surface node to an on-ramp's surface node, or from an off-ramp's surface node to it. Tables are built per period and ramp.
const accessGraph = new Map<string, Graph>();
const accessTable = new Map<string, Float64Array>();
const rampAccess = (r: Ramp, period: string): Float64Array => {
  const key = `${period}|${r.kind}|${r.surface}`;
  let t = accessTable.get(key);
  if (t) return t;
  let g = accessGraph.get(period);
  if (!g) { g = buildGraph(net.nodes as never, net.links as never, net.turnBans ?? [], period, SIM_ROUTE_PARAMS, controlDelayArray(net.links as never, period, controlDelays)); accessGraph.set(period, g); }
  t = new Float64Array(net.nodes.length).fill(Infinity);
  const idx = new Map(net.nodes.map((n, i) => [n.id, i]));
  if (r.kind === 'on') { const h = costToGo(g, r.surface, g.cost); for (const n of net.nodes) for (const l of g.outLinks.get(n.id) ?? []) t[idx.get(n.id)!] = Math.min(t[idx.get(n.id)!], h[l]); }
  else { const { dist } = treeFrom(g, r.surface, null); for (const n of net.nodes) for (const l of g.inLinks.get(n.id) ?? []) t[idx.get(n.id)!] = Math.min(t[idx.get(n.id)!], dist[l]); }
  accessTable.set(key, t);
  return t;
};
const nodeIndex = new Map(net.nodes.map((n, i) => [n.id, i]));
const summary: { id: string; total: number; through: number; local: number; ramp: number; rampLocal: number; localInternal: number; dropped: number; fw: Map<number, { out: number; in: number }>; rampDest: Map<number, number> }[] = [];

// Per-period totals by type from a final flow list (car flows only).
function summarizeFlows(flows: Flow[]) {
  const gateIds = new Set(gates.map((g) => g.id));
  let thrOut = 0, locOut = 0, rampOut = 0, rampLocal = 0;
  const fwPer = new Map<number, { out: number; in: number }>(fwGates.map((g) => [g.id, { out: 0, in: 0 }] as const));
  const rampDest = new Map<number, number>(); // PM-style destination table: surface gate or local node id -> ramp-off veh/h
  for (const fl of flows) {
    if (fl.mode) continue;
    const fo = fwPer.get(fl.origin), fd = fwPer.get(fl.destination);
    if (fo || fd) {
      rampOut += fl.vehPerHour;
      if (fo) { fo.out += fl.vehPerHour; rampDest.set(fl.destination, (rampDest.get(fl.destination) ?? 0) + fl.vehPerHour); }
      if (fd) fd.in += fl.vehPerHour;
      if (!gateIds.has(fo ? fl.destination : fl.origin)) rampLocal += fl.vehPerHour;
    } else if (gateIds.has(fl.origin) && gateIds.has(fl.destination)) thrOut += fl.vehPerHour;
    else locOut += fl.vehPerHour;
  }
  return { total: thrOut + locOut + rampOut, through: thrOut, local: locOut, ramp: rampOut, rampLocal, fw: fwPer, rampDest };
}
/** Trips a block offers at the assumed rates in period `pid` (before any count calibration). */
const trips0 = (b: LocalBlock, pid: string) => {
  const sc0 = lo.vehicleModeShare * lo.peakHourShare[pid];
  const resTrips = b.res * lo.residentsPerWorker * lo.dailyTripsPerResidentWorker * sc0;
  const jobTrips = b.jobs * lo.dailyTripsPerJob * sc0;
  return { outTotal: resTrips * lo.originShareResidents[pid] + jobTrips * (1 - lo.destShareJobs[pid]), inTotal: resTrips * (1 - lo.originShareResidents[pid]) + jobTrips * lo.destShareJobs[pid] };
};
if (countEnds && lo.countCalibration?.enabled) {
  const area = [...localNodes.values()].filter((b) => nodeById.get(b.node)!.inStudyArea);
  for (const [pid, e] of Object.entries(countEnds)) {
    const rawO = area.reduce((a, b) => a + trips0(b, pid).outTotal * lo.externalShareOfResidentTrips, 0), rawD = area.reduce((a, b) => a + trips0(b, pid).inTotal * lo.externalShareOfResidentTrips, 0);
    localScale[pid] = { o: e.origins / rawO, d: e.destinations / rawD, rawO, rawD, targetO: e.origins, targetD: e.destinations };
  }
}
let throughDebug: string[] = [];
const periLog: string[] = [];
let unroutableDropped = 0;

// Cordon prior (change compact-model-extent, design D8): an area whose extent names a parent takes as its trip table the parent's trips cut at the
// extent (tools/cordon-prior.ts), in place of the gravity and class-default table. Gates no parent route crosses keep their class-default trips; counted
// gates are scaled to their counts. The count fit then runs on top as usual.
interface Prior { inputs: { childNetwork: string }; parent: string; periods: Record<string, { flows: [number, number, number][]; stats: Record<string, number> }> }
const priorPath: string | null = areaCfg?.extent?.parent ? `target/cordon/${cfg.area}.${training ? 'training' : 'shipped'}.prior.json` : null;
const prior: Prior | null = (() => {
  if (!priorPath) return null;
  if (!existsSync(priorPath)) { console.error(`No cordon prior at ${priorPath}: the area's extent names parent "${areaCfg.extent.parent}"; run \`npx tsx tools/cordon-prior.ts ${cfg.area}\` after the parent's demand.`); process.exit(1); }
  const pr = JSON.parse(readFileSync(priorPath, 'utf8')) as Prior;
  const netSha = createHash('sha256').update(readFileSync(cfg.network)).digest('hex');
  if (pr.inputs.childNetwork !== netSha) { console.error(`${priorPath} was cut for another network than ${cfg.network}; rerun tools/cordon-prior.ts`); process.exit(1); }
  return pr;
})();
const priorLog: { period: string; fromParent: number; fallback: number; counted: { id: number; dir: string; before: number; target: number }[] }[] = [];
const gateProv = new Map<number, 'counted' | 'parent' | 'class default'>();
function applyPrior(pid: string, flowsMap: Map<string, number>) {
  const next = new Map<string, number>();
  const touched = new Set<number>();
  let fromParent = 0;
  for (const [o, d, v] of prior!.periods[pid].flows) {
    if (!nodeById.has(o) || !nodeById.has(d)) continue;
    next.set(`${o}>${d}`, v); touched.add(o); touched.add(d); fromParent += v;
  }
  const surface = new Set(gates.map((g) => g.id));
  let fallback = 0;
  for (const [k, v] of flowsMap) {
    const [o, d] = k.split('>').map(Number);
    if ((surface.has(o) && !touched.has(o)) || (surface.has(d) && !touched.has(d))) { next.set(k, (next.get(k) ?? 0) + v); fallback += v; }
  }
  // A count sets a gate's total only when it was taken near the gate (`cordonPrior.ownCountM`, ASSUMPTION); a count taken farther in acts where it was
  // taken, as a station of the fit, and the gate keeps the parent's trips.
  const ownM: number = cfg.cordonPrior?.ownCountM ?? 400;
  const counted = gates.filter((g) => g.kind !== 'ASSUMPTION' && g.countDistM !== null && g.countDistM !== undefined && g.countDistM <= ownM);
  const sumAt = (id: number, dir: 'in' | 'out') => { let s = 0; for (const [k, v] of next) { const [o, d] = k.split('>').map(Number); if ((dir === 'in' ? o : d) === id) s += v; } return s; };
  const firstSums = counted.flatMap((g) => (['in', 'out'] as const).map((dir) => ({ id: g.id, dir, before: sumAt(g.id, dir), target: dir === 'in' ? g.inT[pid] : g.outT[pid] })));
  for (let it = 0; it < 30; it++) for (const g of counted) for (const dir of ['in', 'out'] as const) {
    const tgt = dir === 'in' ? g.inT[pid] : g.outT[pid], s = sumAt(g.id, dir);
    if (!(s > 0 && tgt > 0)) continue;
    for (const [k, v] of next) { const [o, d] = k.split('>').map(Number); if ((dir === 'in' ? o : d) === g.id) next.set(k, (v * tgt) / s); }
  }
  for (const g of gates) gateProv.set(g.id, counted.includes(g) ? 'counted' : touched.has(g.id) ? 'parent' : 'class default');
  for (const g of fwGates) gateProv.set(g.id, touched.has(g.id) ? 'parent' : 'class default');
  priorLog.push({ period: pid, fromParent, fallback, counted: firstSums });
  flowsMap.clear();
  for (const [k, v] of next) if (v > 0) flowsMap.set(k, v);
}

for (const p of cfg.periods as { id: string; label: string }[]) {
  const local = new Map<string, number>();
  const add = (o: number, d: number, v: number) => { if (o !== d && v > 0) local.set(`${o}>${d}`, (local.get(`${o}>${d}`) ?? 0) + v); };
  const scale = lo.vehicleModeShare * lo.peakHourShare[p.id];
  const origShare = lo.originShareResidents[p.id], destShare = lo.destShareJobs[p.id];
  const locList = [...localNodes.values()];
  for (const g of gates) { g.locIn[p.id] = 0; g.locOut[p.id] = 0; }
  const rawLocal: { o: number; d: number; v: number; gateO?: Gate; gateD?: Gate }[] = [];
  const blockTrips0 = (b: LocalBlock) => trips0(b, p.id);
  const inArea = (b: LocalBlock) => nodeById.get(b.node)!.inStudyArea;
  // `neighborM`: nodes outside the study area within this distance of it are the same neighborhood across the boundary street; the assumed trip rate misses the same
  // non-work trips there (ASSUMPTION), so they take `neighborScale` times the study-area factor.
  const nbrM = lo.countCalibration?.neighborM ?? 0;
  const areaNodes = nbrM > 0 ? net.nodes.filter((n) => n.inStudyArea) : [];
  const nbrNear = new Map<number, boolean>();
  const isNeighbor = (b: LocalBlock) => {
    if (!nbrM || inArea(b)) return false;
    let v = nbrNear.get(b.node);
    if (v === undefined) { const q = nodeById.get(b.node)!; v = areaNodes.some((n) => Math.hypot(n.x - q.x, n.y - q.y) <= nbrM); nbrNear.set(b.node, v); }
    return v;
  };
  const blockTrips = (b: LocalBlock) => {
    const t = blockTrips0(b);
    const nb = isNeighbor(b);
    if (!lo.countCalibration?.enabled || !countEnds || (!inArea(b) && !nb)) return t;
    const cap = lo.countCalibration.maxScale ?? 4;
    const counted = [vc!.periods.am, vc!.periods.pm].map((x) => localScale[x]).filter(Boolean);
    const sc = nb ? lo.countCalibration.neighborScale ?? 1 : 1;
    const f = (k: 'o' | 'd') => Math.min(localScale[p.id]?.[k] ?? counted.reduce((a, x) => a + x[k], 0) / counted.length, cap) * sc;
    return { outTotal: t.outTotal * f('o'), inTotal: t.inTotal * f('d') };
  };

  // ---- Freeway-ramp trips (ASSUMPTION destination choice; volumes DATA/ASSUMPTION per ramp) ----
  // Surface gate in/out targets are shared with ramp trips: ramp trips count toward the gate's flows and are removed
  // from the residual that the through (Furness) step must fill. Ramp trips with a local end replace part of that
  // block's external trips. Freeway mainline-to-mainline trips are not generated (they never touch surface streets).
  const rampFlows = new Map<string, number>();
  const rampAtGate = new Map<number, { in: number; out: number }>(gates.map((g) => [g.id, { in: 0, out: 0 }] as [number, { in: number; out: number }]));
  const rampAtBlock = new Map<number, { in: number; out: number }>(locList.map((b) => [b.node, { in: 0, out: 0 }] as [number, { in: number; out: number }]));
  const capLeft = new Map(gates.map((g) => [g.id, { in: g.inT[p.id] * rc.maxShareOfGate, out: g.outT[p.id] * rc.maxShareOfGate }] as [number, { in: number; out: number }]));
  const dst = rc.destination;
  // Ramp demand sits at the freeway mainline gates: origin (off-ramp traffic) or destination (on-ramp traffic) is the gate, not a
  // ramp, so the router picks the ramp. A gate's volume is the sum of the shares of the ramps it can reach (ramp ADT split equally
  // among the mainline gates that feed or take the ramp). Its surface ends are drawn with direction plausibility averaged over those
  // ramps weighted by volume, so a ramp's own bearing no longer pins a trip to that ramp.
  // `destination.pooling` 'gate' draws the surface ends once per mainline gate over all the ramps it reaches; 'ramp' draws them per ramp (the
  // ramp's own volume, bearing and access time) and sends them to the gate(s) that ramp reaches, so ramps far apart that share a gate are not pooled.
  const units: { gid: number; kind: 'off' | 'on'; parts: { r: Ramp; vol: number }[] }[] = [];
  if (dst.pooling === 'ramp') {
    for (const r of [...ramps].sort((a, b) => rampVeh(b, p.id) - rampVeh(a, p.id))) for (const gid of r.gates) units.push({ gid, kind: r.kind, parts: [{ r, vol: rampVeh(r, p.id) }] });
  } else {
    for (const fg of fwGates) for (const kind of ['off', 'on'] as const) units.push({ gid: fg.id, kind, parts: ramps.filter((r) => r.kind === kind && r.gates.includes(fg.id)).map((r) => ({ r, vol: rampVeh(r, p.id) })) });
  }
  for (const { gid, kind, parts: allParts } of units) {
    const parts = allParts.filter((q) => q.vol > 0);
    const vol = parts.reduce((a, q) => a + q.vol, 0);
    if (vol <= 0) continue;
    // Access decay: a surface end far (in router time) from the ramps this gate can reach is unlikely to use them (ASSUMPTION, accessTauS; 0 = off).
    const tau: number = dst.accessTauS ?? 0;
    const access = parts.map((q) => (tau > 0 ? rampAccess(q.r, p.id) : null));
    const plaus = (x: number, y: number, node: number) => parts.reduce((a, q, qi) => {
      const rn = nodeById.get(q.r.surface)!;
      const pref = bearing(center[0], center[1], rn.x, rn.y); // inward: from the ramp toward the study-area center
      const decay = access[qi] ? Math.exp(-access[qi]![nodeIndex.get(node)!] / tau) : 1;
      return a + (q.vol / vol) * Math.max(dst.directionFloor, Math.exp(-((angDiff(bearing(x, y, rn.x, rn.y), pref) / dst.directionSigmaDeg) ** 2))) * decay;
    }, 0);
    const off = kind === 'off', side = off ? 'out' : 'in'; // ends at surface: gate outflow (off) or gate inflow (on)
    const gc = gates.map((g) => { const n = nodeById.get(g.id)!; return { id: g.id, w: (off ? g.outT[p.id] : g.inT[p.id]) * plaus(n.x, n.y, g.id), room: capLeft.get(g.id)![side] }; }).filter((c) => c.w > 0 && c.room > 0 && (off ? routable(gid, c.id) : routable(c.id, gid)));
    // `studyEndFreewayCap`: at most this share of a study-area block's external trip ends pairs with a freeway (ASSUMPTION; the observed freeway share of trips on the
    // counted blocks is 45 to 68%), so the rest of the ends go to surface gates and nodes and the streets' remaining volume has to be non-freeway traffic.
    const lc = locList.map((b) => {
      const t = off ? blockTrips(b).inTotal : blockTrips(b).outTotal;
      const capped = rc.studyEndFreewayCap !== undefined && nodeById.get(b.node)!.inStudyArea;
      const room = capped ? Math.max(0, rc.studyEndFreewayCap * lo.externalShareOfResidentTrips * t - rampAtBlock.get(b.node)![off ? 'in' : 'out']) : Infinity;
      return { id: b.node, w: t * plaus(b.x, b.y, b.node), room };
    }).filter((c) => c.w > 0 && c.room > 0 && (off ? routable(gid, c.id) : routable(c.id, gid)));
    const lShare = lc.length ? rc.localShare : 0;
    // Gate part: water-filling so no gate exceeds its remaining ramp cap.
    const give = new Map<number, number>();
    let rem = vol * (1 - lShare), act = gc.slice();
    for (let it = 0; it < 50 && rem > 1e-6 && act.length; it++) {
      const sw = act.reduce((a, c) => a + c.w, 0);
      let used = 0;
      const next: typeof act = [];
      for (const c of act) {
        const x = (rem * c.w) / sw, room = c.room - (give.get(c.id) ?? 0), y = Math.min(x, room);
        give.set(c.id, (give.get(c.id) ?? 0) + y); used += y;
        if (x < room - 1e-9) next.push(c);
      }
      rem -= used; act = next;
    }
    const placed = [...give.values()].reduce((a, c) => a + c, 0);
    const lVol = vol - placed; // local share plus any gate part that could not be placed
    for (const [id, v] of give) {
      rampFlows.set(off ? `${gid}>${id}` : `${id}>${gid}`, (rampFlows.get(off ? `${gid}>${id}` : `${id}>${gid}`) ?? 0) + v);
      capLeft.get(id)![side] -= v; rampAtGate.get(id)![side] += v;
    }
    // Water-filling over the local candidates so no capped block takes more than its room.
    const lGive = new Map<number, number>();
    let remL = lVol, actL = lc.slice();
    for (let it = 0; it < 50 && remL > 1e-6 && actL.length; it++) {
      const sw = actL.reduce((a, c) => a + c.w, 0);
      let used = 0;
      const next: typeof actL = [];
      for (const c of actL) {
        const x = (remL * c.w) / sw, room = c.room - (lGive.get(c.id) ?? 0), y = Math.min(x, room);
        lGive.set(c.id, (lGive.get(c.id) ?? 0) + y); used += y;
        if (x < room - 1e-9) next.push(c);
      }
      remL -= used; actL = next;
    }
    for (const [id, v] of lGive) {
      const k = off ? `${gid}>${id}` : `${id}>${gid}`;
      rampFlows.set(k, (rampFlows.get(k) ?? 0) + v);
      rampAtBlock.get(id)![off ? 'in' : 'out'] += v;
    }
  }

  for (const b of locList) {
    const { outTotal: outT0, inTotal: inT0 } = blockTrips(b);
    const taken = rampAtBlock.get(b.node)!;
    const outTotal = Math.max(0, outT0 - taken.out / lo.externalShareOfResidentTrips), inTotal = Math.max(0, inT0 - taken.in / lo.externalShareOfResidentTrips);
    const sOut = Object.values(b.outSectors).reduce((a, c) => a + c, 0), sIn = Object.values(b.inSectors).reduce((a, c) => a + c, 0);
    const fallbackSec = Object.fromEntries(SECTORS.map((s) => [s, 1]));
    const outS = sOut ? b.outSectors : fallbackSec, inS = sIn ? b.inSectors : fallbackSec;
    const oT = Object.values(outS).reduce((a, c) => a + c, 0), iT = Object.values(inS).reduce((a, c) => a + c, 0);
    // External share of trips: DATA-derived directional mix (LODES), share itself ASSUMPTION.
    for (const [s, n] of Object.entries(outS)) {
      const wOut = gateWeights(s, p.id, 'out');
      gates.forEach((g, i) => { const v = outTotal * lo.externalShareOfResidentTrips * (n / oT) * wOut[i]; if (v > 0 && routable(b.node, g.id)) rawLocal.push({ o: b.node, d: g.id, v, gateD: g }); });
    }
    for (const [s, n] of Object.entries(inS)) {
      const w = gateWeights(s, p.id, 'in');
      gates.forEach((g, i) => { const v = inTotal * lo.externalShareOfResidentTrips * (n / iT) * w[i]; if (v > 0 && routable(g.id, b.node)) rawLocal.push({ o: g.id, d: b.node, v, gateO: g }); });
    }
  }
  // Cap local gate usage at maxLocalShareOfGate of each gate target (leaves room for through trips).
  const fromGate = new Map<Gate, typeof rawLocal>(), toGate = new Map<Gate, typeof rawLocal>();
  for (const r of rawLocal) {
    if (r.gateO) (fromGate.get(r.gateO) ?? fromGate.set(r.gateO, []).get(r.gateO)!).push(r);
    if (r.gateD) (toGate.get(r.gateD) ?? toGate.set(r.gateD, []).get(r.gateD)!).push(r);
  }
  for (const g of gates) {
    const ins = fromGate.get(g) ?? [], outs = toGate.get(g) ?? [];
    const inSum = ins.reduce((a, r) => a + r.v, 0);
    const outSum = outs.reduce((a, r) => a + r.v, 0);
    const fi = inSum > g.inT[p.id] * lo.maxLocalShareOfGate ? (g.inT[p.id] * lo.maxLocalShareOfGate) / inSum : 1;
    const fo = outSum > g.outT[p.id] * lo.maxLocalShareOfGate ? (g.outT[p.id] * lo.maxLocalShareOfGate) / outSum : 1;
    for (const r of ins) r.v *= fi;
    for (const r of outs) r.v *= fo;
  }
  for (const r of rawLocal) { add(r.o, r.d, r.v); if (r.gateO) r.gateO.locIn[p.id] += r.v; if (r.gateD) r.gateD.locOut[p.id] += r.v; }

  // Internal-internal local trips: remaining share, gravity by attraction x exp(-d/decay).
  let internalTotal = 0;
  if (locList.length > 1) {
    for (const o of locList) {
      const prod = (o.res * lo.residentsPerWorker * lo.dailyTripsPerResidentWorker * origShare + o.jobs * lo.dailyTripsPerJob * (1 - destShare)) * scale * (1 - lo.externalShareOfResidentTrips);
      const w = locList.map((d) => (d === o ? 0 : (d.jobs + d.res * 0.3 + 1) * Math.exp(-Math.hypot(d.x - o.x, d.y - o.y) / lo.internalDecayM)));
      const ws = w.reduce((a, c) => a + c, 0) || 1;
      locList.forEach((d, i) => { if (w[i] > 0) { add(o.node, d.node, (prod * w[i]) / ws); internalTotal += (prod * w[i]) / ws; } });
    }
  }

  // Through trips: gate inflow minus local = through supply; gate outflow minus local = through demand. Furness balanced.
  const n = gates.length;
  let R = gates.map((g) => Math.max(0, g.inT[p.id] - g.locIn[p.id] - rampAtGate.get(g.id)!.in));
  let C = gates.map((g) => Math.max(0, g.outT[p.id] - g.locOut[p.id] - rampAtGate.get(g.id)!.out));
  const rs = R.reduce((a, b) => a + b, 0), cs = C.reduce((a, b) => a + b, 0);
  const gv = cfg.gravity;
  // Balancing: inflow supply and outflow demand of the residual gate volumes differ (in the PM peak the assumed gates are net exporters, inbound share 0.45; in the AM peak net importers).
  // With `balanceKeepsCounted` the counted gates (DATA) keep both their inflow and outflow and only the assumed gates are scaled on the side with the surplus; if the counted
  // volume alone exceeds the other side, every gate is scaled to it (the earlier behavior, which scaled the outflow of every gate to 0.77 of its target in the PM peak).
  const isCounted = gates.map((g) => g.kind !== 'ASSUMPTION');
  const sideCounted = (v: number[]) => v.reduce((a, c, j) => a + (isCounted[j] ? c : 0), 0);
  const keepCounted = (v: number[], other: number) => !!gv.balanceKeepsCounted && sideCounted(v) <= other && v.reduce((a, c) => a + c, 0) > sideCounted(v);
  if (rs >= cs) {
    if (keepCounted(R, cs)) { const rc = sideCounted(R); R = R.map((r, j) => (isCounted[j] ? r : (r * (cs - rc)) / (rs - rc))); }
    else C = C.map((c) => (c * rs) / (cs || 1));
  } else if (keepCounted(C, rs)) { const cc = sideCounted(C); C = C.map((c, j) => (isCounted[j] ? c : (c * (rs - cc)) / (cs - cc))); }
  else C = C.map((c) => (c * rs) / (cs || 1));
  const peri = cfg.peripheral?.enabled ? cfg.peripheral : null;
  const gpos = gates.map((g) => perimeterPos([nodeById.get(g.id)!.x, nodeById.get(g.id)!.y], rect));
  const isCorner = (i: number, j: number) => {
    if (!peri) return false;
    const st = statOf(gates[i].id, gates[j].id);
    return !!st && (perimeterGap(gpos[i], gpos[j], perimTotal) < peri.cornerClip.minPerimeterGapM || st.maxEdge < peri.cornerClip.edgeBandM);
  };
  const seedOf = (): number[][] => gates.map((gi, i) => gates.map((gj, j) => {
    if (!routable(gi.id, gj.id)) return 0;
    const d = angDiff(gi.deg, gj.deg);
    let f = d >= 135 ? gv.oppositeBonus : d >= 75 ? gv.adjacentFactor : d >= 40 ? gv.adjacentFactor * 0.5 : gv.uTurnPenalty;
    if (gi.street && gi.street === gj.street && d >= 75) f *= gv.sameStreetBonus;
    return f * Math.max(C[j], 1e-6);
  }));
  const furness = (seed: number[][]) => {
    const T = seed.map((r) => r.slice());
    for (let it = 0; it < gv.furnessIterations; it++) {
      for (let i = 0; i < n; i++) { const s = T[i].reduce((a, b) => a + b, 0); if (s > 0) for (let j = 0; j < n; j++) T[i][j] *= R[i] / s; }
      for (let j = 0; j < n; j++) { let s = 0; for (let i = 0; i < n; i++) s += T[i][j]; if (s > 0) for (let i = 0; i < n; i++) T[i][j] *= C[j] / s; }
    }
    return T;
  };
  const sumT = (T: number[][]) => T.reduce((a, r) => a + r.reduce((b, c) => b + c, 0), 0);
  const T0 = furness(seedOf());
  const T = T0.map((r) => r.slice());
  if (peri) {
    // Rule P1: corner-clipping pairs (gates close together along the perimeter, or a route that stays near the model edge) are dropped, not reallocated.
    // Their volume leaves the gates' totals (counted gates included); the accounting below says how much. Reallocating it to other pairs at the same gates
    // was tried and lengthened the trips: the PM peak completed 7% fewer trips at the same offered volume (calibration record, step S2).
    let corner = 0, edge = 0, gap = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (T0[i][j] > 0 && isCorner(i, j)) {
      corner += T0[i][j]; T[i][j] = 0;
      const st = statOf(gates[i].id, gates[j].id)!;
      if (perimeterGap(gpos[i], gpos[j], perimTotal) < peri.cornerClip.minPerimeterGapM) gap += T0[i][j];
      if (st.maxEdge < peri.cornerClip.edgeBandM) edge += T0[i][j];
    }
    // Rule P2: a gate's modeled volume (through + local + ramp) may not exceed min(target, lane capacity); the excess is taken from its peripheral gate-to-gate trips only.
    // Counted gates keep their count: their non-peripheral trips are never reduced, so a counted corridor that the cordon cannot serve is a network finding, not a demand fix.
    let capCut = 0, capShort = 0;
    const capDetail: string[] = [];
    for (let it = 0; it < 3; it++) for (const dir of ['in', 'out'] as const) for (let g = 0; g < n; g++) {
      const gate = gates[g], lanes = laneSum(gate.id, dir === 'in' ? 'from' : 'to');
      const cap = Math.min(dir === 'in' ? gate.inT[p.id] : gate.outT[p.id], lanes * cordon.signalizedVehPerHourPerLane);
      const thr = dir === 'in' ? T[g].reduce((a, c) => a + c, 0) : T.reduce((a, r) => a + r[g], 0);
      const other = dir === 'in' ? gate.locIn[p.id] + rampAtGate.get(gate.id)!.in : gate.locOut[p.id] + rampAtGate.get(gate.id)!.out;
      const excess = thr + other - cap;
      if (excess <= 1e-6) continue;
      const pair = (k: number): [number, number] => (dir === 'in' ? [gate.id, gates[k].id] : [gates[k].id, gate.id]);
      const val = (k: number) => (dir === 'in' ? T[g][k] : T[k][g]);
      const idx = gates.map((_, k) => k).filter((k) => { const st = statOf(...pair(k)); return st && relevanceOf(st, peri.nearM) === 'peripheral' && val(k) > 0; });
      const per = idx.reduce((a, k) => a + val(k), 0);
      const cut = Math.min(excess, per);
      if (per > 0) for (const k of idx) { const c = (cut * val(k)) / per; if (dir === 'in') T[g][k] -= c; else T[k][g] -= c; }
      capCut += cut; if (excess > per) capShort += excess - per;
      if (it === 0 && excess > 5) capDetail.push(`${gate.id} ${gateName(gate.id)} ${dir} target ${(dir === 'in' ? gate.inT[p.id] : gate.outT[p.id]).toFixed(0)}, lane cap ${(lanes * cordon.signalizedVehPerHourPerLane).toFixed(0)}, other ${other.toFixed(0)}, through ${thr.toFixed(0)}, cut ${cut.toFixed(0)}`);
    }
    periLog.push(`${p.id}: P1 dropped ${corner.toFixed(0)} veh/h of ${sumT(T0).toFixed(0)} through veh/h (perimeter gap < ${peri.cornerClip.minPerimeterGapM} m ${gap.toFixed(0)}, route within ${peri.cornerClip.edgeBandM} m of the edge ${edge.toFixed(0)}; the two overlap by ${(gap + edge - corner).toFixed(0)}); P2 cap removed ${capCut.toFixed(0)} veh/h of peripheral trips, ${capShort.toFixed(0)} veh/h above cap with no peripheral trips left${capDetail.length ? '\n    ' + capDetail.join('\n    ') : ''}`);
  }
  let throughTotal = 0;
  const flowsMap = new Map(local);
  const thr = new Map<string, number>();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (T[i][j] > 0) { thr.set(`${gates[i].id}>${gates[j].id}`, T[i][j]); throughTotal += T[i][j]; }
  if (p.id === lastPeriod) throughDebug = [`through supply ${rs.toFixed(0)} vs demand ${cs.toFixed(0)} veh/h (demand scaled to supply)`];
  for (const [k, v] of thr) flowsMap.set(k, (flowsMap.get(k) ?? 0) + v);
  for (const [k, v] of rampFlows) flowsMap.set(k, (flowsMap.get(k) ?? 0) + v);
  if (prior) applyPrior(p.id, flowsMap);

  // Prune: drop < min, cap count, renormalize to preserve total.
  for (const k of [...flowsMap.keys()]) { const [o, d] = k.split('>').map(Number); const ok = (nodeById.get(o)!.gate ? caps(o).canIn : true) && (nodeById.get(d)!.gate ? caps(d).canOut : true) && routable(o, d); if (!ok) { unroutableDropped += flowsMap.get(k)!; flowsMap.delete(k); } }
  // Pruning keeps the largest flows; each class (ramp, gate-to-gate through, local) is renormalized to its own pre-pruning total so that the
  // tail cut cannot inflate one class at the expense of the accounting (BUGFIX: a single global factor scaled the ramp volume 23% above ADT x K).
  const fwIds = new Set(fwGates.map((g) => g.id));
  const clsOf = (k: string) => { const [o, d] = k.split('>').map(Number); return fwIds.has(o) || fwIds.has(d) ? 'ramp' : gates.some((g) => g.id === o) && gates.some((g) => g.id === d) ? 'through' : 'local'; };
  const before: Record<string, number> = { ramp: 0, through: 0, local: 0 }, after: Record<string, number> = { ramp: 0, through: 0, local: 0 };
  for (const [k, v] of flowsMap) before[clsOf(k)] += v;
  // Thinning: flows at or above a threshold t are kept; a smaller flow v is kept with probability v/t and then carries t, so every origin's
  // and destination's expected volume is unchanged (t is chosen so that about maxFlows flows remain). Seeded, so the file is reproducible.
  const sorted = [...flowsMap].sort((a, b) => b[1] - a[1]);
  let tLo = 0, tHi = sorted[0]?.[1] ?? 1;
  for (let it = 0; it < 60; it++) { const t = (tLo + tHi) / 2; const n = sorted.reduce((a, [, v]) => a + Math.min(1, v / t), 0); if (n > cfg.maxFlows) tLo = t; else tHi = t; }
  const tcut = Math.max(tHi, cfg.minFlowVehPerHour);
  let seedState = 12345 + p.id.length * 977;
  const rnd = () => { seedState = (seedState + 0x6d2b79f5) | 0; let z = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
  let list: [string, number][] = [];
  for (const [k, v] of sorted) { if (v >= tcut) list.push([k, v]); else if (rnd() < v / tcut) list.push([k, tcut]); }
  for (const [k, v] of list) after[clsOf(k)] += v;
  // Per class, iterative proportional fitting on the retained pairs restores each origin's and destination's pre-pruning volume
  // (a gate's inflow stays equal to its target), then one factor restores the class total.
  const keep = list.map(([k, v]) => ({ k, o: +k.split('>')[0], d: +k.split('>')[1], c: clsOf(k), v }));
  const rowT = new Map<string, number>(), colT = new Map<string, number>();
  for (const [k, v] of flowsMap) { const [o, d] = k.split('>').map(Number), c = clsOf(k); rowT.set(`${c}|${o}`, (rowT.get(`${c}|${o}`) ?? 0) + v); colT.set(`${c}|${d}`, (colT.get(`${c}|${d}`) ?? 0) + v); }
  for (let it = 0; it < 40; it++) {
    for (const side of ['o', 'd'] as const) {
      const sums = new Map<string, number>();
      for (const q of keep) sums.set(`${q.c}|${q[side]}`, (sums.get(`${q.c}|${q[side]}`) ?? 0) + q.v);
      const tgt = side === 'o' ? rowT : colT;
      for (const q of keep) { const s0 = sums.get(`${q.c}|${q[side]}`)!; if (s0 > 0) q.v *= tgt.get(`${q.c}|${q[side]}`)! / s0; }
    }
  }
  const after2: Record<string, number> = { ramp: 0, through: 0, local: 0 };
  for (const q of keep) after2[q.c] += q.v;
  const fac: Record<string, number> = Object.fromEntries(Object.keys(before).map((c) => [c, after2[c] > 0 ? before[c] / after2[c] : 1]));
  if (p.id === lastPeriod) throughDebug.push(`pruning kept ${(100 * (after.ramp + after.through + after.local) / (before.ramp + before.through + before.local)).toFixed(0)}% of the volume; after fitting, class total factors ramp ${fac.ramp.toFixed(3)}, through ${fac.through.toFixed(3)}, local ${fac.local.toFixed(3)}`);
  const flows: Flow[] = keep.map((q) => ({ origin: q.o, destination: q.d, vehPerHour: Math.round(q.v * fac[q.c] * 100) / 100 })).filter((q) => q.vehPerHour > 0);
  summary.push({ id: p.id, ...summarizeFlows(flows), localInternal: internalTotal, dropped: flowsMap.size - list.length });
  outPeriods.push({ id: p.id, label: p.label, flows });
}

if (prior && !training) {
  const f0 = (x: number) => Math.round(x).toLocaleString('en-US').replace(/,/g, '');
  const pm = outPeriods.find((q) => q.id === lastPeriod)!;
  const at = (id: number, dir: 'in' | 'out') => pm.flows.filter((q) => !q.mode && (dir === 'in' ? q.origin : q.destination) === id).reduce((a, q) => a + q.vehPerHour, 0);
  const L = [`# Cordon prior: ${cfg.area}`, '', `Generated by \`tools/build-demand.ts\` (do not edit). The trip table is the ${prior.parent} demand cut at this area's extent (\`tools/cordon-prior.ts\`, ${priorPath}), before the count fit. Change compact-model-extent, design D8.`, '', '| Period | Parent car trips | Assumed movement flows left out | Prior (trips cut at the extent) | Freeway to freeway left out | Lost at an unmatched gate / node | Taken into the table | Class-default trips kept at gates no parent route crosses |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const q of priorLog) { const s = prior.periods[q.period].stats; L.push(`| ${q.period} | ${f0(s.parentCars)} | ${f0(s.assumedLeftOut)} | ${f0(s.crossing)} | ${f0(s.freewayToFreeway)} | ${s.lostGate.toFixed(1)} / ${s.lostNode.toFixed(1)} | ${f0(q.fromParent)} | ${f0(q.fallback)} |`); }
  L.push('', 'Counted gates: the prior\'s trips at the gate before and after scaling to the count (veh/h):', '', '| Period | Gate | Street | Direction | Prior | Count |', '| --- | --- | --- | --- | --- | --- |');
  for (const q of priorLog) for (const c of q.counted) L.push(`| ${q.period} | ${c.id} | ${gateName(c.id)} | ${c.dir} | ${f0(c.before)} | ${f0(c.target)} |`);
  const all = [...gates.map((g) => ({ id: g.id, cls: g.cls, def: `${f0(g.inT[lastPeriod])} / ${f0(g.outT[lastPeriod])}${g.kind !== 'ASSUMPTION' ? ` (${g.kind}, taken ${g.countDistM === null || g.countDistM === undefined ? '?' : Math.round(g.countDistM)} m from the gate)` : ' (class default)'}` })), ...fwGates.map((g) => ({ id: g.id, cls: 'motorway', def: 'ramp ADT' }))];
  const tally = new Map<string, number>();
  for (const g of all) tally.set(gateProv.get(g.id) ?? 'class default', (tally.get(gateProv.get(g.id) ?? 'class default') ?? 0) + 1);
  L.push('', `Gates by what sets their trips: ${[...tally].map(([k, v]) => `${k} ${v}`).join(', ')}.`, '', `| Gate | Street | Class | Set by | PM in / out offered (before the count fit) | PM class default or count, in / out (as built) |`, '| --- | --- | --- | --- | --- | --- |');
  for (const g of all) L.push(`| ${g.id} | ${gateName(g.id)} | ${g.cls} | ${gateProv.get(g.id) ?? 'class default'} | ${f0(at(g.id, 'in'))} / ${f0(at(g.id, 'out'))} | ${g.def} |`);
  writeOut(`data/demand/${cfg.area}.cordon.md`, L.join('\n') + '\n');
}
const gateById = new Map(gates.map((g) => [g.id, g]));
const fwIdSet = new Set(fwGates.map((g) => g.id));
const typeOf = (o: number, d: number): FlowType => (fwIdSet.has(o) || fwIdSet.has(d) ? 'ramp' : gateById.has(o) && gateById.has(d) ? 'through' : 'local');

// ---------- count-constrained fit (baseline-calibration, seventh round): static assignment, matrix adjustment to link counts, capacity guard ----------
// Offered car trips are assigned to free-flow shortest paths (tools/lib/assign.ts mirrors the simulator's router); every count the pipeline holds becomes a
// target volume on directed links (tools/lib/demand-fit.ts); flows are scaled until assigned volumes match [VanZuylen1980], [Willumsen1981]. Walking and biking are untouched.
// Gates on one street within PAIR_M of each other that take the same count (same source text) split it: connected groups, keyed by the lowest node id.
const gateGroup = (id: number): string => {
  const seen = new Set([id]), st = [id];
  const src = gates.find((g) => g.id === id)?.source;
  while (st.length) {
    const a = nodeById.get(st.pop()!)!;
    for (const q of gates) {
      if (seen.has(q.id) || q.source !== src || q.kind === 'ASSUMPTION') continue;
      const b = nodeById.get(q.id)!;
      if (Math.hypot(a.x - b.x, a.y - b.y) <= PAIR_M && [...linkNames(q.id)].some((nm) => linkNames(a.id).has(nm))) { seen.add(q.id); st.push(q.id); }
    }
  }
  return String(Math.min(...seen));
};
// Measured link delays (tools/cost-loop.ts writes them from a simulator run; absent or a different network: free-flow and BPR costs only).
function loadMeasured(fc: { assignment?: { measured?: { file: string; alpha: number; weight?: number } } }) {
  const m = fc.assignment?.measured;
  if (!m || !existsSync(m.file)) return undefined;
  const j = JSON.parse(readFileSync(m.file, 'utf8'));
  if (j.links !== net.links.length) { console.warn(`${m.file}: written for ${j.links} links, the network has ${net.links.length}; measured delays skipped`); return undefined; }
  return { delayS: j.delayS as Record<string, number[]>, alpha: m.alpha, weight: m.weight, source: `${m.file}, ${j.note}` };
}
// A through-car target counts distinct trips with both ends outside the study area that visit any link of the corridor.
// Ceilings on the gates no gate count holds (calibration round 49, `countFit.gatePriorTotals`, absent by default). The anchor is the static fit of the same view and period; tolerance and weight are ASSUMPTIONS.
function loadGatePrior(fc: { gatePriorTotals?: { anchor: string; tolerancePct: number; weight: number; scope?: string } }, notes: string[]): GatePriorConfig | undefined {
  const g = fc.gatePriorTotals;
  if (!g) return undefined;
  if (g.anchor !== 'staticFit' || !(Number.isFinite(g.tolerancePct) && g.tolerancePct >= 0) || !(Number.isFinite(g.weight) && g.weight > 0)) throw new Error('countFit.gatePriorTotals needs anchor "staticFit", tolerancePct >= 0 and weight > 0');
  if (g.scope !== undefined && g.scope !== 'gates' && g.scope !== 'allNodes' && g.scope !== 'outsideStudyArea') throw new Error('countFit.gatePriorTotals.scope must be "gates", "allNodes" or "outsideStudyArea"');
  const scope = g.scope === 'allNodes' ? 'allNodes' as const : g.scope === 'outsideStudyArea' ? 'outsideStudyArea' as const : 'gates' as const;
  notes.push(scope === 'outsideStudyArea'
    ? `node prior ceilings (ASSUMPTION, round 52): in a period whose stations take simulated membership, every gate direction and every non-gate node direction outside the study area that no gate station in the fit counts is held to at most its car total in the static fit of the same view and period plus ${g.tolerancePct}% (weight ${g.weight}); non-gate nodes inside the study area have no ceiling; no count value sets a ceiling`
    : scope === 'allNodes'
    ? `node prior ceilings (ASSUMPTION, round 50): in a period whose stations take simulated membership, every node direction (origin or destination of a car flow, gates and non-gate nodes) that no gate station in the fit counts is held to at most its car total in the static fit of the same view and period plus ${g.tolerancePct}% (weight ${g.weight}); no count value sets a ceiling`
    : `gate prior ceilings (ASSUMPTION, round 49): in a period whose stations take simulated membership, every gate direction that no gate station in the fit counts is held to at most its car total in the static fit of the same view and period plus ${g.tolerancePct}% (weight ${g.weight}); no count value sets a ceiling`);
  return { tolerancePct: g.tolerancePct, weight: g.weight, gateIds: net.nodes.filter((q) => q.gate).map((q) => q.id), scope, studyIds: net.nodes.filter((q) => q.inStudyArea).map((q) => q.id) };
}

function loadThrough(fc: { stationsOutput?: string; endAlong?: { weight: number; seedPairs?: boolean }; throughTargets?: { enabled: boolean | 'report'; targets: string; weight: number; otherPeriods?: 'ceiling' | 'none'; measured?: { file: string; priorTrips: number }; measuredStations?: string[]; measuredStationsTraining?: string; simulatedMembership?: { method: 'export-supported'; file: string; trainingFile: string; priorTrips: number; throughTargets?: boolean; shares?: boolean; routeWeightPerBlock?: boolean; endAlong?: boolean } } }, notes: string[]): ThroughFit | undefined {
  const tt = fc.throughTargets;
  if (!tt?.enabled) return undefined;
  const tf = JSON.parse(readFileSync(tt.targets, 'utf8'));
  const nodeBy = new Map(net.nodes.map((n: { id: number; x: number; y: number }) => [n.id, n]));
  const heldBlocks = new Set([...withheldSt].flatMap((id) => { const m = id.match(/^count block (\d+)$/); return m ? [Number(m[1])] : []; }));
  const targets: ThroughTarget[] = [];
  for (const t of tf.selectLink ?? []) {
    if (!t.fitThrough) continue;
    const label = `${t.street} ${t.direction}`;
    const target = corridorThroughCounts(t, periodIds);
    if (!Object.keys(target).length) { notes.push(`through target ${label}: no positive measured unique-corridor through count for these periods`); continue; }
    const blk = resolveBlock(net.links as never, nodeBy as never, t.street, t.direction, t.between ?? []);
    if (!blk.links.length || blk.note.startsWith('FALLBACK')) throw new Error(`through target ${label}: street run not found (${blk.note})`);
    if (training && blk.links.some((l) => heldBlocks.has(l))) { notes.push(`through target ${label}: its street run holds a held-out block; left out of the training view`); continue; }
    targets.push({
      id: throughTargetId(label), label: `${label}, through cars (${t.between?.join(' to ') ?? ''})`, links: blk.links,
      target, lo: target, hi: target, ceiling: [], derived: [], weight: tt.weight, basis: 'Observed unique trips with both ends outside the study area on the corridor',
    });
  }
  if (!targets.length) notes.push('No comparable unique-corridor through counts enter this fit. Whole-street traversal counts are scored on the end-to-end path.');
  let measured: ThroughFit['measured'];
  // Calibration round 48 (off unless the entry is present): every station the report binary exports takes the membership of the loop's file of this view (tools/membership-loop.ts).
  const sm = tt.simulatedMembership;
  for (const k of ['throughTargets', 'shares', 'routeWeightPerBlock', 'endAlong'] as const) if (sm && sm[k] !== undefined && typeof sm[k] !== 'boolean') throw new Error(`countFit.throughTargets.simulatedMembership.${k} must be true or false`);
  // Round 51 sub-switches: through targets and select-link shares take the simulated block pairs of the loop's file. Absent, rounds 48 to 50.
  // Round 53 sub-switch endAlong: the count's "ended along the street" figures of the select-link runs are fit targets (weight countFit.endAlong.weight). Like the whole-street route stations they describe the
  // whole street between its ends, so a run with a held block on it is left out of the training view (the same test as the through targets).
  let endAlong: { weight: number; skip: string[]; seedPairs?: boolean; seeded?: Record<string, Set<string>> } | undefined;
  if (sm?.endAlong) {
    const w = fc.endAlong?.weight;
    if (!(typeof w === 'number' && Number.isFinite(w) && w > 0)) throw new Error('simulatedMembership.endAlong needs countFit.endAlong.weight > 0');
    if (!sm.shares) throw new Error('simulatedMembership.endAlong needs simulatedMembership.shares (the block pairs of the runs)');
    const skip: string[] = [];
    for (const t of tf.selectLink ?? []) {
      if (!t.endAlongVehPerHour) continue;
      const label = `${t.street} ${t.direction}`, blk = resolveBlock(net.links as never, nodeBy as never, t.street, t.direction, t.between ?? []);
      if (training && blk.links.some((l) => heldBlocks.has(l))) { skip.push(label); notes.push(`end-along target ${label}: its street run holds a held-out block; left out of the training view`); }
    }
    const sp = fc.endAlong?.seedPairs;
    if (sp !== undefined && typeof sp !== 'boolean') throw new Error('countFit.endAlong.seedPairs must be true or false');
    endAlong = { weight: w, skip, ...(sp ? { seedPairs: true, seeded: {} as Record<string, Set<string>> } : {}) };
  } else if (fc.endAlong) throw new Error('countFit.endAlong is read only with simulatedMembership.endAlong true');
  const simulated = sm && (sm.throughTargets !== undefined || sm.shares !== undefined || sm.routeWeightPerBlock !== undefined || sm.endAlong !== undefined) ? { throughTargets: !!sm.throughTargets, shares: !!sm.shares, ...(sm.routeWeightPerBlock ? { routeWeightPerBlock: true } : {}), ...(endAlong ? { endAlong } : {}) } : undefined;
  const mf = sm ? { file: sm.file, priorTrips: sm.priorTrips } : tt.measured;
  const membershipFile = sm ? (training ? sm.trainingFile : sm.file) : training ? tt.measuredStationsTraining : mf?.file;
  if (membershipFile && existsSync(membershipFile)) {
    const j = JSON.parse(readFileSync(membershipFile, 'utf8'));
    const stationPath = fc.stationsOutput && (existsSync(outPath(fc.stationsOutput)) ? outPath(fc.stationsOutput) : fc.stationsOutput);
    const evidence = {
      view, network: sha(cfg.network) ?? '', split: manifestHash ?? '', config: sha(cfgPath) ?? '', stations: stationPath ? sha(stationPath) ?? '' : '',
      targets: sha(tt.targets) ?? '', countFile: vc?.enabled ? sha(vc.file) ?? '' : '', stationCountVersion: 2, ...(training && manifest ? { withheld: withheldDigest(manifest) } : {}),
      simulator: j.evidence?.stationCountVersion === 2 ? simBin('fingerprint', []).trim() : '',
    };
    if (j.network === net.id && sameMembershipEvidence(j.evidence, evidence)) { measured = j.periods; notes.push(`Simulated membership from ${membershipFile} (${view} view)`); }
    else if (sm) { console.error(staleMembershipMessage(membershipFile, j.network === net.id ? [] : ['network id'], membershipEvidenceMismatches(j.evidence, evidence), j.evidence, evidence)); process.exit(1); }
    else notes.push(`${membershipFile} lacks matching source, detector, split or demand-view evidence. Using static membership.`);
  } else if (mf) notes.push(`No simulated membership file for the ${view} view${sm ? ` (${membershipFile})` : ''}. Using static route shares.`);
  return { targets, inStudy: new Set(net.nodes.filter((n: { inStudyArea?: boolean }) => n.inStudyArea).map((n: { id: number }) => n.id)), measured, priorTrips: mf?.priorTrips ?? 5, reportOnly: tt.enabled === 'report', measuredStations: sm ? 'all' : tt.measuredStations, ...(simulated ? { simulated } : {}) };
}
const localScaleLines = (): string[] => {
  if (!countEnds || !Object.keys(localScale).length) return [];
  const f = (x: number) => Math.round(x).toLocaleString('en-US').replace(/,/g, '');
  const L = ['', '## Local trip ends scaled to the volunteer count', '', 'Study-area blocks only. The count implies trip ends as vehicles entering (leaving) less the cars that drive a whole counted street; the offered ends are the external-share trips the assumed rates give. Factor = implied / offered, applied to the block rates (capped; midday takes the mean of the AM and PM factors). Entries and exits are the 18 access points and their reverse links.', '', '| Period | Entering | Leaving | Through (whole streets) | Implied destinations | Implied origins | Offered destinations | Offered origins | Factor destinations | Factor origins |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const [pid, e] of Object.entries(countEnds)) { const q = localScale[pid]; L.push(`| ${pid} | ${f(e.entries)} | ${f(e.exits)} | ${f(e.through)} | ${f(e.destinations)} | ${f(e.origins)} | ${f(q.rawD)} | ${f(q.rawO)} | ${q.d.toFixed(2)} | ${q.o.toFixed(2)} |`); }
  for (const [pid, e] of Object.entries(countEnds)) if (e.filled.length) L.push('', `ASSUMPTION, ${pid}: ${e.filled.length} entries or exits were not counted in this period and take the other period's count times the AM-to-PM ratio of the entries counted in both (entering ${e.fillRatio.entering?.toFixed(2) ?? '-'}, leaving ${e.fillRatio.leaving?.toFixed(2) ?? '-'}), instead of counting as zero: ${e.filled.join('; ')}.`);
  return L;
};
let fitText = '';
const assumedReports: AssumedReport[] = [];
const fitResults: PeriodResult[] = [];
const fc = cfg.countFit;
const links = net.links;
if (fc?.enabled) {
  const stationNotes: string[] = [];
  if (cdLoad.used === false && cdLoad.reason) stationNotes.push(cdLoad.reason);
  stationNotes.push(...rampKNoteLines, ...deadEndNotes);
  const stations = buildStations({
    nodes: net.nodes as never, links: net.links as NetLinkIn[], periodIds, lastPeriod, periodFactors: pf, kFactor: cfg.kFactor, rampKFactor: rampK, center,
    inBbox: (x, y) => x >= rect.minX && x <= rect.maxX && y >= rect.minY && y <= rect.maxY,
    streetKey, gates: gates.map((g) => ({ id: g.id, kind: g.kind, street: g.street, source: g.source, year: g.year, sourceId: g.sourceId, record: g.record, inflowDirection: g.inflowDirection, shareIn: g.shareIn, shareOut: g.shareOut, inT: g.inT, outT: g.outT, group: gateGroup(g.id) })),
    tmcs: tmcs.map((c) => ({ id: c.id, year: c.year, x: c.x, y: c.y, legs: c.legs, legStreets: c.legStreets })),
    ramps: ramps.map((r) => { const v = rampVol.get(r)!; return { kind: r.kind, surface: r.surface, streets: r.streets, adt: v.adt, adtKind: v.kind, source: v.source, rows: v.rows, year: v.year }; }),
    overrides: (cfg.adtOverrides ?? []).filter((o: { source: string }) => !withheldObs.has(overrideObservation(o.source))).map((o: { street: string; adt: number; factor?: number; lat: number; lon: number; source: string; year?: number }) => { const [x, y] = toXY(o.lat, o.lon); return { street: o.street, adt: o.adt, factor: o.factor, x, y, source: o.source, year: o.year ?? null }; }),
    cfg: { tmcNodeMaxM: fc.tmcNodeMaxM, stationRadiusM: fc.stationRadiusM, weights: fc.weights, tolerancePct: fc.tolerancePct },
  }, stationNotes);
  // Resident volunteer count: measured volumes on the interior streets (blocks, turning movements, whole-street routes) as count stations (data/demand/README.md).
  let countRep: CountReport | null = null;
  if (countRes) {
    const res = countRes;
    const countYear = /(\d{4})-\d\d-\d\d/.test(countFile!.source.id) ? Number(/(\d{4})-\d\d-\d\d/.exec(countFile!.source.id)![1]) : null;
    countRep = res.report;
    for (const q of res.stations) {
      stations.push({
        id: q.id, kind: 'count', label: q.label, basis: q.basis, links: q.links, target: Object.fromEntries(periodIds.map((p) => [p, q.target[p] ?? 0])), weight: q.weight, tolPct: q.tolPct,
        records: [{ key: q.id, share: 1 }], source: 'volunteer-count', year: countYear, held: q.held, derived: q.derived, feature: q.feature, weightByPeriod: q.weightByPeriod, corridor: q.corridor,
      });
    }
    stationNotes.push(`volunteer count: ${res.report.blocks.mapped} of ${res.report.blocks.total} counted block values mapped to ${res.stations.filter((q) => q.family === 'block').length} directed links (${res.report.blocks.held} held out), ${res.report.movements.used} turning movements and ${res.report.routes.used} whole-street routes as constraints`);
  }
  // Published intersection counts (environmental review documents; data/demand/README.md, seventeenth round): legs, turning movements, counted ramps.
  const ic = cfg.intersectionCounts as (IxConfig & { enabled: boolean }) | undefined;
  if (ic?.enabled) {
    const pmF = pf[ic.periods.pm]?.volume, midF = ic.periods.midday ? pf[ic.periods.midday]?.volume : undefined;
    const res = intersectionStations(JSON.parse(readFileSync(ic.file, 'utf8')) as IxFile, net as never, { ...ic, freewayClass: (cfg.freewayClasses ?? ['motorway'])[0] }, toXY, pmF && midF ? midF / pmF : null);
    for (const q of res.stations) {
      if (withheldSt.has(q.id)) continue;
      if (q.rampLinks) {
        const i = stations.findIndex((st) => st.kind === 'ramp' && st.links.length === q.rampLinks!.length && st.links.every((l) => q.rampLinks!.includes(l)));
        if (i >= 0) { stationNotes.push(`${stations[i].label}: its ADT x K station (${periodIds.map((p) => Math.round(stations[i].target[p])).join(' / ')} veh/h) is replaced by the peak-hour count ${q.label} (${periodIds.map((p) => Math.round(q.target[p] ?? 0)).join(' / ')}); a counted hour comes before an assumed K`); const old = stations[i], r = (q.target[ic.periods.pm] ?? 0) / (old.target[ic.periods.pm] || 1); for (const p of periodIds) if (!q.target[p] && r > 0) { q.target[p] = old.target[p] * r; (q.derived ??= []).push(p); } stations.splice(i, 1);
          // Ramps that share one published ADT row each took an equal part of it. With one of them counted, the others share what the row leaves, at the assumed K: a shared row is left out of the ramp K estimate (round 46), and a count above the row's ADT x the estimated K would leave the others nothing.
          const sib = stations.filter((st) => st.kind === 'ramp' && st.basis === old.basis);
          if (sib.length) { for (const p of periodIds) { const rest = Math.max(0, old.target[p] * (rc.kFactor / rampK) * (sib.length + 1) - (q.target[p] ?? 0)) / sib.length; for (const st of sib) st.target[p] = rest; } stationNotes.push(`${sib.map((st) => st.label).join(', ')}: shares the ADT row of the counted ramp above and takes the rest of it (${periodIds.map((p) => Math.round(sib[0].target[p])).join(' / ')} veh/h)`); }
        }
      }
      stations.push({ id: q.id, kind: 'tmc', label: q.label, basis: q.basis, links: q.links, detectors: q.detectors, target: Object.fromEntries(periodIds.map((p) => [p, q.target[p] ?? 0])), weight: q.weight, tolPct: q.tolPct, records: [{ key: q.id, share: 1 }], feature: q.feature, weightByPeriod: q.weightByPeriod, corridor: q.corridor, source: q.source, year: q.year, ramp: !!q.rampLinks, derived: q.derived });
    }
    stationNotes.push(`intersection counts: ${res.report.intersections} intersections give ${res.report.legs} leg volumes (${res.report.ramps} on ramps) and ${res.report.movements} turning movements`, ...res.report.notes);
  }
  // Targets of the other periods of an ADT-based or gate station, or of an Oakland turning-count leg (a PM count), are the PM value times the period factors (ASSUMPTION), not counts: the station rule leaves them out.
  for (const q of stations) if (q.kind === 'caltrans' || q.kind === 'ramp' || q.kind === 'gate' || q.source === 'oakland-tmc') q.derived = [...new Set([...(q.derived ?? []), ...periodIds.filter((p) => p !== lastPeriod && (q.target[p] ?? 0) > 0)])];
  if (fc.validation?.enabled) {
    const countById = new Map((countFull?.stations ?? []).map((q) => [q.id, q]));
    const splitStations: SplitStation[] = stations.map((q) => {
      const base = splitStationOf(q), c = q.kind === 'count' ? countById.get(q.id) : undefined;
      if (!c) return base;
      return c.family === 'block' ? { ...base, preset: c.held, blockLink: c.links[0] } : { ...base, aggregate: { supportLinks: c.support ?? c.touches ?? [], reason: c.family === 'route' ? 'whole-street route: covers every block of the street between its ends' : 'turning movement: covers its two links' } };
    });
    if (freezeOnly) {
      const m = freezeSplit(cfg.area, splitStations, { ...DEFAULT_RULE, fraction: fc.validation.fraction ?? DEFAULT_RULE.fraction, minPerCorridor: fc.validation.minPerCorridor ?? DEFAULT_RULE.minPerCorridor, salt: fc.validation.splitSalt ?? DEFAULT_RULE.salt });
      mkdirSync(dirname(outPath(splitFile)), { recursive: true });
      writeOut(splitFile, manifestText(m));
      const nHeld = m.groups.filter((g) => g.held).reduce((a, g) => a + g.stations.length, 0);
      console.log(`Split manifest ${outPath(splitFile)}: ${m.groups.length} dependency groups over ${splitStations.filter((q) => !q.aggregate).length} scored stations, ${m.groups.filter((g) => g.held).length} groups (${nHeld} stations) held out, ${m.withheldAggregates.length} aggregate counts left out of training because they overlap held blocks.`);
      process.exit(0);
    }
    const derivedProblems = derivedGroupProblems(manifest!, stations);
    if (derivedProblems.length) throw new Error(`derived targets and the split disagree (a target from a daily total must sit in a group of daily-total observations, and the reverse):\n  ${derivedProblems.slice(0, 12).join('\n  ')}`);
    if (training) {
      const leaks = stations.filter((q) => withheldSt.has(q.id) || stationObservations(q).some((o) => withheldObs.has(o)));
      if (leaks.length) throw new Error(`training view still holds withheld observations: ${leaks.map((q) => q.id).join('; ')}`);
      stationNotes.push(`training view of split ${manifestHash!.slice(0, 12)}: ${withheldObs.size} observations of held groups and ${manifest!.withheldAggregates.length} aggregate counts overlapping held blocks are removed from the gate totals, ramp volumes, trip ends, assumed movements and the fit`);
    } else {
      const problems = checkManifest(manifest!, splitStations);
      if (manifest!.rule.fraction !== (fc.validation.fraction ?? DEFAULT_RULE.fraction) || manifest!.rule.minPerCorridor !== (fc.validation.minPerCorridor ?? DEFAULT_RULE.minPerCorridor)) problems.push('countFit.validation fraction or minPerCorridor differ from the rule recorded in the manifest');
      if (problems.length) throw new Error(`the split manifest ${splitFile} does not match this build (re-freeze it with --freeze-split):\n  ${problems.slice(0, 12).join('\n  ')}`);
      const drawn = applySplit(stations, manifest!);
      const held = stations.filter((q) => heldStationIds(manifest!).has(q.id));
      stationNotes.push(`derived targets (change derived-targets-not-judged): ${drawn.length - held.length} of the ${drawn.length} stations the frozen draw holds have a target derived from a daily total (Caltrans AADT or ramp ADT times assumed factors). They are never held out: they are in the fit in both views, and the stations file records the draw, not this rule`);
      stationNotes.push(`validation set (frozen split ${manifestHash!.slice(0, 12)}, rule ${manifest!.rule.name}): ${held.length} of ${stations.length} stations in ${manifest!.groups.filter(isHeldGroup).length} dependency groups are held out of the cross-validation demand, which is built from the training view with their observations removed (about ${Math.round(100 * (fc.validation.fraction ?? 0.25))}% of each corridor, at least one per corridor); ${manifest!.withheldAggregates.length} aggregate counts overlapping held blocks are left out of that demand and are not scored; they are reported separately`);
    }
  }
  // Link groups (countFit.linkGroups, off by default): stations of one source row become one station over the sum of their links. After the split, which names the members.
  const lg = mergeLinkGroups(stations, fc.linkGroups as LinkGroupConfig[] | undefined, periodIds);
  if (lg.notes.length) { stations.splice(0, stations.length, ...lg.stations); stationNotes.push(...lg.notes); console.log(lg.notes.join('\n')); }
  const rcy = fc.recency as RecencyConfig | undefined;
  if (rcy?.enabled) {
    const sum = applyRecency(stations, rcy);
    stationNotes.push(`recency weights (ASSUMPTION, reference year ${rcy.referenceYear}): ${sum.sources.map((r) => `${r.source} ${yearLabel(r.year)}: ${r.stations} stations, weight x${r.weight}${r.exempt ? ' (ramp stations, exempt from the age bands)' : ''}${r.weight === 0 ? ' (held out of the fit)' : ''}${r.growth !== 1 ? `, counts x${r.growth.toFixed(3)} for growth` : ''}`).join('; ')}`);
  }
  const stationsText = () => JSON.stringify({ area: cfg.area, note: 'Count stations for the calibration report: links are indices into the network link list, detectors give the measured start or stop line per link where known, targets are veh/h per period, held = validation only (excluded from the fit). Gate stations have no links. Count stations of the volunteer count with a feature (turning movement or whole-street path) have no links either; entries lists the interior links that start at a surface arterial.', entries: countRep?.entries.map((e) => ({ side: e.side, label: e.label, link: e.link, counted: e.counted })), stations: stations.map((q) => ({ id: q.id, kind: q.kind, label: q.label, corridor: corridorOf(q), held: !!q.held, source: q.source ?? null, year: q.year ?? null, derived: q.derived, links: q.links, detectors: q.detectors, feature: q.feature, target: Object.fromEntries(Object.entries(q.target).map(([k, v]) => [k, Math.round(v as number)])) })) });
  if (fc.stationsOutput && !training) writeOut(fc.stationsOutput, stationsText());
  // The training view fits targets of its own (a ramp whose sibling it splits off, for one); the assessment scores the cross-validation demand against these.
  const trainingStations = trainingStationsPath(fc.validation?.demandOutput);
  if (training && trainingStations) writeOut(trainingStations, stationsText());
  const overused = overusedRecords(stations);
  if (overused.length) throw new Error(`a count is used by more than one station: ${overused.join('; ')}`);
  const fitCfg: FitConfig = {
    fit: { lo: fc.bounds.lo, hi: fc.bounds.hi, byType: fc.bounds.byType, maxIter: fc.maxIter, tol: fc.tol, damping: fc.damping, uncounted: fc.uncounted.rule, volumeWeightedMedian: fc.uncounted.volumeWeighted, stationary: fc.stationary ?? 1e-4, softStep: fc.softStep ?? 1e-3, stallWindow: fc.stallWindow ?? 25, stallGain: fc.stallGain ?? 0.002, blockedShare: fc.blockedShare ?? 0.8, band: 0, shareTol: fc.shareTol ?? 0.02 },
    draws: fc.draws, dispersion: fc.dispersion,
    ...(rc.choice?.enabled ? { rampChoice: offRamps } : {}),
    assignment: fc.assignment ? { method: fc.assignment.method, iterations: fc.assignment.iterations, drawsPerPass: fc.assignment.drawsPerPass, alpha: fc.assignment.alpha, beta: fc.assignment.beta, dispersion: fc.assignment.dispersion, rounds: fc.assignment.rounds } : undefined,
    measured: loadMeasured(fc),
    controlDelays,
    through: loadThrough(fc, stationNotes),
    gatePrior: loadGatePrior(fc, stationNotes),
    implied: fc.implied?.enabled && fc.shares?.enabled ? { weight: fc.implied.weight } : undefined,
    shares: fc.shares?.enabled ? { targets: withoutRampShares(JSON.parse(readFileSync(fc.shares.targets, 'utf8')), fc.shares.excludeRampVia, stationNotes), weight: fc.shares.weight, pmPeriod: lastPeriod } : undefined,
    guard: { enabled: fc.capacityGuard.enabled, excessShare: fc.capacityGuard.excessShare, weight: fc.capacityGuard.weight, capacity: fc.capacityGuard.capacity },
  };
  const flowsBy: Record<string, { origin: number; destination: number; vehPerHour: number }[]> = {};
  if (process.env.FIT_DUMP) writeFileAtomic(process.env.FIT_DUMP, JSON.stringify({ stations, periods: Object.fromEntries(outPeriods.map((q) => { const cars = q.flows.filter((f) => !f.mode); return [q.id, { flows: cars, types: cars.map((f) => typeOf(f.origin, f.destination)) }]; })) }));
  // Assumed movement flows (ASSUMPTION, round 20): counted turning movements the trip table cannot reach get flows that must make them (tools/lib/assumed-movements.ts).
  const amCfg = cfg.assumedMovementFlows as { enabled: boolean; naturalDetour?: number; movements: AssumedMovementCfg[] } | undefined;
  if (amCfg?.enabled && countRes) {
    const ns = nodeStreets(net as never);
    // An assumed movement is built from a counted movement. In the training view it is dropped only when that count is withheld; a withheld route count that its intent shares derive from (`sharesFrom`) makes the intents neutral (prepareAssumedMovement).
    const maps = amCfg.movements.flatMap((mv) => {
      const mm = mapMovement({ ...mv.count, period: 'pm', vehicles: 0 }, net as never, ns);
      if (mm.a === null || mm.b === null) throw new Error(`assumed movement ${mv.id}: ${mm.reason}`);
      const st = countRes.stations.find((q) => q.feature?.kind === 'move' && q.feature.a === mm.a && q.feature.b === mm.b);
      if (!st) {
        if (training && withheldSt.has(`count move ${mm.a}>${mm.b}`)) { stationNotes.push(`assumed movement ${mv.id}: its counted movement overlaps a held block and is withheld; not assumed in the training view`); return []; }
        throw new Error(`assumed movement ${mv.id}: no counted movement station for links ${mm.a} to ${mm.b}`);
      }
      const prep = prepareAssumedMovement(mv, { training, withheld: withheldSt, firstOf: (ws) => {
        const k = ws.lastIndexOf(' ');
        const route = resolveBlock(net.links as never, nodeById as never, ws.slice(0, k), ws.slice(k + 1), vc!.fullRouteEnds);
        return route.links.length && !route.note.startsWith('FALLBACK') ? net.links[route.links[0]].id : undefined;
      } });
      if (prep.note) stationNotes.push(prep.note);
      return [{ mv: { naturalDetour: amCfg.naturalDetour, ...prep.mv }, a: mm.a, b: mm.b, st, first: prep.first, raw: rawMovementCounts(countFile!, net as never, ns, mm.a, mm.b) }];
    });
    const grp = groups ? { groupOf: (id: number) => groupOfNode(groups, nodeById, id), expand: (ref: string | string[]) => expandGroups(groups, ref) } : undefined;
    for (const per of outPeriods) {
      const g = buildGraph(net.nodes as never, net.links as never, net.turnBans ?? [], per.id, SIM_ROUTE_PARAMS, controlDelayArray(net.links as never, per.id, controlDelays));
      const seed = per.flows.filter((q) => !q.mode && !q.via);
      const carves = new Map<number, number>(), hard = new Map<number, number>();
      for (const { mv, a, b, st, first, raw } of maps) {
        const target = st.target[per.id] ?? 0;
        if (!(target > 0)) {
          const below = per.id === vc!.periods.am ? raw.am : per.id === vc!.periods.pm ? raw.pm : 0;
          if (below > 0) assumedReports.push(belowMinReport(mv, per.id, below, vc!.minMovementVeh));
          continue;
        }
        const pm = st.target[lastPeriod] || target;
        const r = assumedMovementFlows(mv, a, b, target, per.id, seed, g, (id) => !!nodeById.get(id)?.inStudyArea, grp, target / pm, first);
        per.flows.push(...(withAlternatives(r.flows, { cfg: mv, a, b }, maps.map((q) => ({ cfg: q.mv, a: q.a, b: q.b })), grp) as Flow[]));
        assumedReports.push(r.report);
        for (const [k, v] of r.carve as Carve) carves.set(k, (carves.get(k) ?? 0) + v);
        for (const [k, v] of r.hardCarve as Carve) hard.set(k, (hard.get(k) ?? 0) + v);
      }
      // The plain flows give up the trips that assumed intent flows now carry (never more than 80% of a flow, over all movements together).
      let carved = 0, cutNatural = 0;
      for (const [k, v] of carves) { const d = Math.min(v, 0.8 * seed[k].vehPerHour); seed[k].vehPerHour -= d; carved += d; }
      // Plain flows of other pairs that make a turn on their best route give up what the pinned flows already carry of its count (round 26).
      for (const [k, v] of hard) { const d = Math.min(v, seed[k].vehPerHour); seed[k].vehPerHour -= d; cutNatural += d; }
      if (cutNatural > 0) per.flows = per.flows.filter((q) => q.mode || q.via || q.vehPerHour > 1e-6);
      if (carved > 0) stationNotes.push(`assumed movement intents, ${per.id}: ${carved.toFixed(1)} veh/h taken from plain flows between the same pairs`);
      if (cutNatural > 0) stationNotes.push(`assumed movements, ${per.id} (ASSUMPTION, round 26): ${cutNatural.toFixed(1)} veh/h taken from plain flows of other pairs whose best route makes a counted turn that the pinned flows already fill`);
    }
    stationNotes.push(`assumed movement flows: ${assumedReports.map((r) => `${r.id} ${r.period} ${r.flows} flows, ${r.throughVeh.toFixed(0)} through and ${r.localVeh.toFixed(0)} local veh/h`).join('; ')}`);
  }
  const prepared = outPeriods.map((per) => {
    let cars = per.flows.filter((q) => !q.mode);
    let types = cars.map((q) => typeOf(q.origin, q.destination));
    // Round 53 D8 (off unless countFit.endAlong.seedPairs): pairs that end along a counted street are seeded before the fit, in the shipped view and only where the period has block pairs.
    const seedSwitch = fitCfg.through?.simulated?.endAlong;
    const seeded = seedSwitch?.seedPairs ? seedEndAlong(per.id, cars, types, net.nodes as never, net.links as NetLinkIn[], net.turnBans ?? [], fitCfg, typeOf) : undefined;
    if (seeded) { cars = seeded.flows as typeof cars; types = seeded.types; seedSwitch!.seeded![per.id] = seeded.keys; }
    return { cars, types, seeded };
  });
  // The shipped fit uses every count. The cross-validation demand is the training view (a build of its own), not a first fit on the same preprocessed trips.
  for (const q of stations) q.held = !!q.outOfFit;
  // Each period is fitted in a worker thread of its own (FIT_WORKERS=0: one after another in this thread); the periods share no state.
  const fitted = await Promise.all(outPeriods.map((per, i) => {
    const fa: FitPeriodArgs = [per.id, prepared[i].cars, prepared[i].types, stations, net.nodes as never, net.links as NetLinkIn[], net.turnBans ?? [], fitCfg];
    if (process.env.FIT_WORKERS === '0') return fitPeriod(...fa);
    return new Promise<PeriodResult>((done, fail) => {
      const w = new Worker(new URL('./lib/fit-period-worker.ts', import.meta.url), { workerData: fa, execArgv: ['--import', 'tsx'] });
      w.once('message', done);
      w.once('error', fail);
      w.once('exit', (code) => { if (code !== 0) fail(new Error(`the ${per.id} fit worker exited with code ${code}`)); });
    });
  }));
  for (const [i, per] of outPeriods.entries()) {
    const { cars, types, seeded } = prepared[i];
    const r = fitted[i];
    if (seeded) r.endSeed = seeded.rows;
    fitResults.push(r);
    // Debug aid: every ceiling station of the period (node, direction, pre-fit total, ceiling, final total) as JSON, one file per view and period.
    if (process.env.GATE_PRIOR_DUMP && r.gatePrior) writeFileAtomic(process.env.GATE_PRIOR_DUMP.replace(/\.json$/, `.${view}.${per.id}.json`), JSON.stringify(r.gatePrior.rows));
    if (process.env.ASSIGN_DUMP && per.id === lastPeriod) {
      // Trips of every flow that loads one of the links in ASSIGN_LINKS (comma list of link ids), for the select-link comparison with the simulator.
      const want = new Set((process.env.ASSIGN_LINKS ?? '').split(',').filter(Boolean).map(Number));
      const a = r.assignment;
      const rows: { o: number; d: number; v: number; links: [number, number][] }[] = [];
      for (let k = 0; k < cars.length; k++) {
        const hit: [number, number][] = [];
        for (let i = a.start[k]; i < a.start[k + 1]; i++) if (want.has(links[a.link[i]].id)) hit.push([links[a.link[i]].id, Math.round(a.share[i] * 1000) / 1000]);
        if (hit.length) rows.push({ o: cars[k].origin, d: cars[k].destination, v: Math.round(r.volume[k] * 100) / 100, links: hit });
      }
      writeFileAtomic(process.env.ASSIGN_DUMP, JSON.stringify(rows));
    }
    flowsBy[per.id] = cars.map((q) => ({ ...q }));
    let carOut: Flow[] = cars.map((q, k) => ({ ...q, vehPerHour: r.volume[k] }));
    if (rc.choice?.enabled) {
      const sp = splitByRamp(cars as Flow[], r.volume, r.rampRoutes!, (k) => !cars[k].mode && fwIdSet.has(cars[k].origin) && !fwIdSet.has(cars[k].destination), rc.choice);
      carOut = sp.flows;
      stationNotes.push(`ramp choice made upstream (ASSUMPTION), ${per.id}: ${sp.forced} off-ramp flows got a ramp movement, ${sp.divided} of them divided over two ramps or more; volume by ramp link ${[...sp.byRamp].sort((x, y) => y[1] - x[1]).map(([l, v]) => `${l} ${v.toFixed(0)}`).join(', ')} veh/h`);
    }
    per.flows = [...carOut.map((q) => ({ ...q, vehPerHour: Math.round(q.vehPerHour * 100) / 100 })).filter((q) => q.vehPerHour >= 0.01), ...per.flows.filter((q) => q.mode)];
  }
  for (const s of summary) { const per = outPeriods.find((q) => q.id === s.id)!; Object.assign(s, summarizeFlows(per.flows)); }
  fitText = fitReport(cfg.area, fitResults, flowsBy, { fit: fitCfg.fit, draws: fc.draws, dispersion: fc.dispersion, guardExcess: fc.capacityGuard.excessShare, guardWeight: fc.capacityGuard.weight, guardOn: fc.capacityGuard.enabled, tolOk: fc.tolerancePct.report, shareWeight: fc.shares?.enabled ? fc.shares.weight : undefined, assignment: fitCfg.assignment, links: net.links, composition: fc.composition, recency: fc.recency?.enabled ? { referenceYear: fc.recency.referenceYear, recentYears: fc.recency.recentYears } : undefined }, stationNotes, [...(countRep ? countReportLines(countRep) : []), ...localScaleLines(), ...(assumedReports.length ? assumedReportLines(assumedReports, (id) => `${gateName(id)} (${id})`) : [])]);
  if (fc.output) {
    // The station tables of each period go to a file of their own, so that no report outgrows the repository's file size limit. The training view writes beside it with `.cv` in the name.
    const reportFile: string = training ? fc.output.replace(/\.md$/, '.cv.md') : fc.output;
    const parts = fitText.split(/^(?=## )/m);
    const main: string[] = [];
    for (const part of parts) {
      const m = /^## Stations, (\S+)\n/.exec(part);
      if (!m) { main.push(part); continue; }
      const file = reportFile.replace(/\.md$/, `.stations-${m[1]}.md`);
      writeOut(file, `# Count stations of the demand fit: ${cfg.area}, ${m[1]}\n\nGenerated by \`tools/build-demand.ts\` (do not edit). Part of \`${reportFile}\`.\n\n${part}`);
      main.push(`## Stations, ${m[1]}\n\nThe station table, the fitted and held-out summaries and the held-out table of this period are in \`${file}\`.\n\n`);
    }
    writeOut(reportFile, main.join(''));
  }
}

// ---------- walking and biking (design D6): ASSUMPTION shares and trip lengths; DATA only in the count scaling ----------
interface ActiveSummary { lines: string[] }
const activeSummary: ActiveSummary = { lines: [] };
let pedestrianCount: { node: number; period: string; observedPerHour: number; plannedPerHour: number | null } | undefined;
if (cfg.active) {
  const dir = cfg.raw[cfg.streetCounts?.[0]?.source];
  const counts = dir && existsSync(dir) ? readdirSync(dir).filter((f) => f.includes(cfg.streetCounts[0].filePattern) && f.endsWith('.csv')).map((f) => parseActiveCounts(readFileSync(join(dir, f), 'utf8'))).filter((c) => c !== null) : [];
  const mean = (k: 'pedestrian' | 'bicycle') => (counts.length ? counts.reduce((a, c) => a + c![k], 0) / counts.length : null);
  const countNode = tmc ? net.nodes.reduce((b, n) => (Math.hypot(n.x - tx, n.y - ty) < Math.hypot(b.x - tx, b.y - ty) ? n : b), net.nodes[0]) : null;
  const res = buildActiveFlows({
    nodes: net.nodes, links: net.links, locals: [...localNodes.values()].map((b) => ({ node: b.node, res: b.res, jobs: b.jobs })),
    freewayGates: freewayIds, periodIds, scalePeriod: lastPeriod,
    originShare: lo.originShareResidents, destShare: lo.destShareJobs, tripsPerResident: lo.dailyTripsPerResidentWorker * lo.residentsPerWorker, tripsPerJob: lo.dailyTripsPerJob,
    pedestrianRoutes: (pairs, station) => {
      if (!pairs.length) return [];
      const input = JSON.stringify({ pairs, station });
      const result = simBin('pedestrian_routes', [cfg.network], { input, maxBuffer: 1024 * 1024 + pairs.length * 12 });
      return JSON.parse(result);
    },
    cfg: cfg.active, count: countNode && counts.length ? { node: countNode.id, pedestrian: mean('pedestrian'), bicycle: mean('bicycle') } : null,
  });
  for (const per of outPeriods) per.flows.push(...(res.flows[per.id] as AFlow[]));
  activeSummary.lines.push(`Pedestrian and bicycle flows (persons/h; ${counts.length} Oakland counts)`);
  for (const r of res.reports) {
    const unit = r.mode === 'pedestrian' ? 'crosswalk traversals' : 'bicycle movements';
    if (r.mode === 'pedestrian' && countNode && r.observed !== null) pedestrianCount = { node: countNode.id, period: lastPeriod, observedPerHour: r.observed, plannedPerHour: r.after };
    activeSummary.lines.push(`  ${r.mode}: PM peak ${unit} at the counted intersection ${r.prior === null ? 'n/a' : r.prior.toFixed(0)} before scaling, observed ${r.observed === null ? 'n/a' : r.observed.toFixed(0)}, factor ${r.factor.toFixed(3)}, in the final flow list ${r.after === null ? 'n/a' : r.after.toFixed(0)}`);
    for (const per of outPeriods) {
      const q = r.perPeriod[per.id];
      activeSummary.lines.push(`    ${per.id.padEnd(9)} ${q.total.toFixed(0).padStart(5)}/h in ${String(q.flows).padStart(4)} flows of ${q.candidates} (unroutable demand ${q.unroutable.toFixed(1)} persons/h, to gates ${q.toGates.toFixed(0)}, to commercial streets ${q.toCommercial.toFixed(0)}, gate-to-gate ${q.through.toFixed(0)})`);
    }
  }
  const tot = outPeriods.map((per) => `${per.id} ${per.flows.length}`).join(', ');
  activeSummary.lines.push(`  flows per period, all modes: ${tot}`);
}

// ---------- demand audit: relevance of every car trip to the study area, and the cordon check ----------
const relSum: Record<string, Record<string, Record<Relevance, number>>> = {};
const gateRel = new Map<number, { in: number; out: number; inNear: number; outNear: number }>(gates.map((g) => [g.id, { in: 0, out: 0, inNear: 0, outNear: 0 }]));
for (const per of outPeriods) {
  const t = (relSum[per.id] = { through: { touches: 0, near: 0, peripheral: 0 }, local: { touches: 0, near: 0, peripheral: 0 }, ramp: { touches: 0, near: 0, peripheral: 0 } });
  for (const fl of per.flows) {
    if (fl.mode) continue;
    const st = statOf(fl.origin, fl.destination);
    if (!st) continue;
    const rel = relevanceOf(st, NEAR_M);
    t[typeOf(fl.origin, fl.destination)][rel] += fl.vehPerHour;
    if (per.id === lastPeriod) {
      const o = gateRel.get(fl.origin), d = gateRel.get(fl.destination);
      if (o) { o.in += fl.vehPerHour; if (rel !== 'peripheral') o.inNear += fl.vehPerHour; }
      if (d) { d.out += fl.vehPerHour; if (rel !== 'peripheral') d.outNear += fl.vehPerHour; }
    }
  }
}
const sideRows = new Map<string, { n: number; inflow: number; outflow: number; capIn: number; capOut: number; over: number; excess: number }>();
const gateRows: string[] = [];
const sideOfGate = (id: number) => sideOf([nodeById.get(id)!.x, nodeById.get(id)!.y], rect);
for (const g of [...gates].sort((a, b) => b.inT[lastPeriod] + b.outT[lastPeriod] - a.inT[lastPeriod] - a.outT[lastPeriod])) {
  const r = gateRel.get(g.id)!;
  const side = sideOfGate(g.id);
  const daily = g.adt ?? (g.pmIn + g.pmOut) / cfg.kFactor;
  const capIn = laneSum(g.id, 'from') * cordon.signalizedVehPerHourPerLane, capOut = laneSum(g.id, 'to') * cordon.signalizedVehPerHourPerLane;
  gateRows.push(`| ${g.id} | ${side} | ${gateName(g.id)} | ${g.cls} | ${g.kind === 'ASSUMPTION' ? 'ASSUMPTION' : 'DATA'} | ${Math.round(daily)} | ${g.inT[lastPeriod].toFixed(0)} / ${r.in.toFixed(0)} | ${capIn.toFixed(0)} | ${g.outT[lastPeriod].toFixed(0)} / ${r.out.toFixed(0)} | ${capOut.toFixed(0)} | ${r.in + r.out > 0 ? Math.round((100 * (r.inNear + r.outNear)) / (r.in + r.out)) : '-'} |`);
  const row = sideRows.get(side) ?? sideRows.set(side, { n: 0, inflow: 0, outflow: 0, capIn: 0, capOut: 0, over: 0, excess: 0 }).get(side)!;
  row.n++; row.inflow += r.in; row.outflow += r.out; row.capIn += capIn; row.capOut += capOut;
  for (const [v, c] of [[r.in, capIn], [r.out, capOut]]) if (v > c) { row.over++; row.excess += v - c; }
}
const fwStat = new Map<string, { in: number; out: number; capIn: number; capOut: number }>();
{
  const pm = outPeriods.find((q) => q.id === lastPeriod)!.flows.filter((q) => !q.mode);
  for (const f of fwGates) {
    const side = sideOfGate(f.id), row = fwStat.get(side) ?? fwStat.set(side, { in: 0, out: 0, capIn: 0, capOut: 0 }).get(side)!;
    row.in += pm.filter((q) => q.origin === f.id).reduce((a, q) => a + q.vehPerHour, 0);
    row.out += pm.filter((q) => q.destination === f.id).reduce((a, q) => a + q.vehPerHour, 0);
    row.capIn += laneSum(f.id, 'from') * cordon.freewayVehPerHourPerLane;
    row.capOut += laneSum(f.id, 'to') * cordon.freewayVehPerHourPerLane;
  }
}
{
  const L: string[] = [];
  const f0 = (v: number) => v.toFixed(0);
  L.push(`# Demand audit: ${cfg.area}`, '', 'Generated by `tools/build-demand.ts` (do not edit). Car trips only, PM peak unless a period is named; veh/h. Free-flow route = shortest path by length / speed limit on the network file, no turn bans.', '');
  L.push(`Relevance of a trip: (i) touches = its route uses a link of the study area or of a bounding street; (ii) near = it comes within ${NEAR_M} m of the study-area polygon; (iii) peripheral = it never comes within ${NEAR_M} m.`, '');
  L.push('## Offered trips by relevance', '', '| Period | Type | Touches | Near | Peripheral | Total | Peripheral share |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const per of outPeriods) {
    const t = relSum[per.id];
    const tot = { touches: 0, near: 0, peripheral: 0 };
    for (const ty of ['through', 'local', 'ramp'] as const) {
      const r = t[ty], s = r.touches + r.near + r.peripheral;
      for (const k of Object.keys(tot) as Relevance[]) tot[k] += r[k];
      L.push(`| ${per.id} | ${ty} | ${f0(r.touches)} | ${f0(r.near)} | ${f0(r.peripheral)} | ${f0(s)} | ${pct(r.peripheral, s)} |`);
    }
    const s = tot.touches + tot.near + tot.peripheral;
    L.push(`| ${per.id} | **all** | ${f0(tot.touches)} | ${f0(tot.near)} | ${f0(tot.peripheral)} | ${f0(s)} | ${pct(tot.peripheral, s)} |`);
  }
  L.push('', '## Cordon: modeled gate flow against what the corridors can carry', '', `Capacity = lanes of the link at each surface gate x ${cordon.signalizedVehPerHourPerLane} veh/h per lane (measured signalized capacity of the validation suite, cases b1 and b2, green share 0.5); freeway mainline gates use ${cordon.freewayVehPerHourPerLane} veh/h per lane (case i1). Inflow = trips entering the model at the side, outflow = trips leaving it.`, '');
  L.push('A side total hides single corridors: many residential gates have spare capacity that no demand uses. The last two columns therefore count gate directions whose modeled volume exceeds their own capacity, and the volume above it.', '');
  L.push('| Side | Surface gates | Inflow | Inflow capacity | Ratio | Outflow | Outflow capacity | Ratio | Gate directions over capacity | Volume above capacity | Freeway gates in / capacity | Freeway gates out / capacity |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const sd of ['north', 'east', 'south', 'west']) {
    const r = sideRows.get(sd), fw = fwStat.get(sd);
    if (!r && !fw) continue;
    L.push(`| ${sd} | ${r?.n ?? 0} | ${f0(r?.inflow ?? 0)} | ${f0(r?.capIn ?? 0)} | ${r?.capIn ? ((r.inflow / r.capIn)).toFixed(2) : '-'} | ${f0(r?.outflow ?? 0)} | ${f0(r?.capOut ?? 0)} | ${r?.capOut ? (r.outflow / r.capOut).toFixed(2) : '-'} | ${r?.over ?? 0} | ${f0(r?.excess ?? 0)} | ${fw ? `${f0(fw.in)} / ${f0(fw.capIn)}` : '-'} | ${fw ? `${f0(fw.out)} / ${f0(fw.capOut)}` : '-'} |`);
  }
  L.push('', '## Gates (PM peak)', '', 'Daily volume is the ADT used (class default, Caltrans station) or, for count-based gates, the counted two-way peak volume divided by K. In / out are the target and the modeled volume (target / modeled) entering and leaving the model at the gate. Near share = share of the gate\'s modeled trips (in and out) whose route comes within ' + NEAR_M + ' m of the study area.', '');
  L.push('| Gate | Side | Street | Class | Basis | Daily volume | In (target / modeled) | In capacity | Out (target / modeled) | Out capacity | Near share (%) |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...gateRows);
  if (cfg.audit?.output !== null && !training) writeOut(cfg.audit?.output ?? `data/demand/${cfg.area}.audit.md`, L.join('\n') + '\n');
}

// ---------- provenance ----------
const provenance = [
  { source: 'Oakland Annual Multi-Modal Counts, Raw Data (OakDOT), Telegraph Ave & Alcatraz Ave PM peak turning movements 2018/2019/2021', url: 'https://data.oaklandca.gov/City-Government/Annual-Multi-Modal-Counts-Raw-Data/amtg-eh64', note: tmc ? `DATA. Gate peak in/out volumes on Telegraph and Alcatraz legs; ${tmc.files.length} counts averaged (${tmc.peakHours.join('; ')}). Other periods scaled by ASSUMPTION factors (periodFactors).` : 'not available' },
  { source: 'Caltrans Traffic Volumes AADT (SR-13 Ashby Ave and Tunnel Rd, SR-123 San Pablo Ave)', url: 'https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0', note: 'DATA: AADT stations as gate volumes and link targets, with an ASSUMPTION peak-hour factor and directional share; SR-24 AADT is context only.' },
  { source: 'Caltrans Ramp Volumes on the California State Freeway System, District 4 (ramp ADT, SR-24 ramps)', url: 'https://dot.ca.gov/-/media/dot-media/programs/traffic-operations/documents/census/2021/d04-ramp-adt-2021-a11y.xlsx', note: `DATA: ramp ADT for the ramps found in the network (count year as listed in the build log; the Claremont and Telegraph ramps were last counted in 2012, no growth applied). ASSUMPTION: ramp peak-hour factor, local share of ramp trips, destination choice (gravity x direction plausibility toward the study area), per-gate ramp share cap. Freeway mainline through trips are excluded.` },
  { source: 'US Census LEHD LODES8 CA OD main JT00 2024 and ca_xwalk', url: 'https://lehd.ces.census.gov/data/lodes/LODES8/ca/', note: 'DATA. Resident workers and jobs per block in the bbox and home/work direction mix by compass sector. ASSUMPTION: each block loads the residential-street junctions within 150 m of its centroid in equal parts; in the simulation these trips pull out from the curb along an adjoining block and leave the road along one, not at the junction. Trip rates, mode share, peak-hour shares are ASSUMPTIONS.' },
  { source: "Children's Hospital and Research Center Oakland Campus Master Plan Project, Draft EIR (City of Oakland, 2014), Appendix C", url: 'https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/childrens-hospital-draft-environmental-impact-report-appendix-c.pdf#page=11', note: 'DATA. AM and PM peak-hour turning-movement counts of 2013-09-19 at nine intersections (legs, turns, SR-24 ramps at 52nd St and Martin Luther King Jr Way) as targets of the count fit; observed signal timing at two signals. ASSUMPTION: no growth since the count.' },
  { source: 'Safeway Shopping Center, College and Claremont Avenues, Draft EIR (City of Oakland, 2011)', url: 'https://www.oaklandca.gov/files/assets/city/v/1/planning-amp-building/documents/dp/ceqa/2011-present/college-avenue-safeway-deir_2024-05-10-203917_bvqg.pdf#page=481', note: 'DATA. PM peak-hour demand volumes of 2010-03-16 at five intersections (legs, turns, SR-24 ramps at Clifton St and Hudson St) as targets of the count fit. ASSUMPTION: no growth since the count.' },
  ...(cfg.active ? [{ source: 'Walking and biking demand (pedestrian and bicycle flows, persons per hour)', url: 'data/demand/README.md', note: 'ASSUMPTION: LODES resident workers and jobs supply the trips. Mode shares, trip lengths and destination weights come from the active config. Where an observation is configured, the pedestrian factor uses planned sidewalk crosswalk traversals and the bicycle factor uses routes passing the counted intersection. Each factor applies across the area and periods.' }] : []),
  ...(assumedReports.length ? [{ source: 'Assumed movement flows (trips that make a counted turning movement)', url: 'data/demand/README.md', note: 'ASSUMPTION, not observed trips (project decisions of 2026-11-14). Each turning count is real; the trips that make the movement are not. The Assumptions tab lists each movement with its counted and assigned cars an hour and who the cars are assumed to be.' }] : []),
  { source: 'Assumptions', url: 'data/demand/README.md', note: 'ASSUMPTION: K-factor, period volume factors, per-class default ADT, directional split, trip rates, gravity turning factors, sector-to-gate weights, local trip share capped per gate. Uncalibrated.' }
];

// Cut-through intents (area config `throughIntents`): each car flow gets the index of the intent its origin and destination groups name. Volumes are not touched.
// Freeway ramps are derived from the network (tools/lib/ramps.ts) and written beside the intents: the simulator tallies a through car by the ramp it uses.
const intentRamps = areaCfg?.throughIntents ? deriveRamps(net.nodes, net.links, new Set<string>(cfg.freewayClasses ?? ['motorway']), (areaCfg.throughIntents as ThroughIntentsCfg).ramps) : [];
const intentRes = groups && areaCfg?.throughIntents ? resolveIntents(areaCfg.throughIntents as ThroughIntentsCfg, groups, intentRamps) : [];
if (intentRes.length) {
  for (const per of outPeriods) {
    const vol = annotateFlows(per.flows as IntentFlow[], intentRes, (id) => groupOfNode(groups!, nodeById, id));
    console.log(`Intent flows ${per.id}: ${intentRes.map((r, k) => `${r.out.id} ${vol[k].toFixed(0)}`).join(', ')}, none ${vol[intentRes.length].toFixed(0)} veh/h (all flows, through or not)`);
  }
}
// Provenance of this build for the assessment: which view, and the hashes of the inputs that decide what the demand is (run manifests compare them).
const build = { view, split: manifestHash, config: sha(cfgPath), network: sha(cfg.network), countFile: vc?.enabled ? sha(vc.file) : null, ...(training && manifest ? { withheld: withheldDigest(manifest) } : {}) };
const out = { version: 1, area: cfg.area, pedestrianCount, ...(intentRes.length ? { intents: intentRes.map((r) => r.out), ramps: intentRamps.map(rampOut) } : {}), periods: outPeriods.map((q) => ({ ...q, flows: q.flows.map(viaOut) })), provenance, build };
const demandOut = training ? cfg.countFit.validation.demandOutput : cfg.output;
if (!demandOut) { console.error('countFit.validation.demandOutput is not set; the training view has nowhere to write'); process.exit(1); }
mkdirSync(dirname(outPath(demandOut)), { recursive: true });
writeOut(demandOut, JSON.stringify(out));

// ---------- summary ----------
console.log(`Demand for ${cfg.area}: ${gates.length} surface gates, ${fwGates.length} freeway gates, ${ramps.length} ramps, ${localNodes.size} local nodes (LODES ${lodes ? 'ok' : 'MISSING'}); TMC ${tmc ? 'ok' : 'MISSING'}`);
console.log('\nPeriod        total veh/h  through   local    ramp  (ramp->local)  through%  local%  ramp%  flows  pruned');
for (const s of summary) console.log(`${s.id.padEnd(12)} ${s.total.toFixed(0).padStart(10)} ${s.through.toFixed(0).padStart(8)} ${s.local.toFixed(0).padStart(7)} ${s.ramp.toFixed(0).padStart(7)} ${s.rampLocal.toFixed(0).padStart(14)} ${pct(s.through, s.total).padStart(9)} ${pct(s.local, s.total).padStart(7)} ${pct(s.ramp, s.total).padStart(6)} ${String(outPeriods.find((q) => q.id === s.id)!.flows.length).padStart(6)} ${String(s.dropped).padStart(6)}`);
console.log(throughDebug.join('\n'));
if (classAdtLog.length) console.log('Class defaults:\n  ' + classAdtLog.join('\n  '));
if (periLog.length) console.log('Peripheral rules:\n  ' + periLog.join('\n  '));
if (activeSummary.lines.length) console.log('\n' + activeSummary.lines.join('\n'));
console.log(`Unroutable flows dropped by the final check (all periods, veh/h): ${unroutableDropped.toFixed(1)}`);

console.log('\nFreeway ramps (kind, surface node, surface streets -> freeway gate(s); volume source)');
for (const r of ramps) { const v = rampVol.get(r)!; console.log(`  ${r.kind.padEnd(3)} node ${String(r.surface).padEnd(4)} ${r.streets.join(' / ').padEnd(34)} ${r.kind === 'off' ? 'from' : 'to  '} gate ${r.gates.join(',').padEnd(4)} ADT ${String(Math.round(v.adt)).padStart(6)} ${v.kind}: ${v.source}`); }
console.log('\nFreeway gates, veh/h by period (out = enters the model at the gate, in = leaves it)');
for (const f of fwGates) console.log(`  gate ${String(f.id).padEnd(4)} ${summary.map((s) => `${s.id} out ${s.fw.get(f.id)!.out.toFixed(0)} in ${s.fw.get(f.id)!.in.toFixed(0)}`).join('  |  ')}`);

const lastS = summary.find((s) => s.id === lastPeriod)!;
const offTotal = [...lastS.rampDest.values()].reduce((a, b) => a + b, 0);
const rampXY = ramps.filter((r) => r.kind === 'off').map((r) => nodeById.get(r.surface)!);
const sectorOfNode = (id: number) => { const n = nodeById.get(id)!; return rampXY.length ? sectorOf(bearing(n.x, n.y, rampXY.reduce((a, q) => a + q.x, 0) / rampXY.length, rampXY.reduce((a, q) => a + q.y, 0) / rampXY.length)) : '-'; };
const bySector = new Map<string, number>(), byName = new Map<string, number>();
for (const [id, v] of lastS.rampDest) {
  const loc = !gates.some((g) => g.id === id);
  bySector.set(sectorOfNode(id), (bySector.get(sectorOfNode(id)) ?? 0) + v);
  const nm = loc ? '(in-area local)' : gateName(id);
  byName.set(nm, (byName.get(nm) ?? 0) + v);
}
console.log(`\nFreeway-origin trips (PM peak ${offTotal.toFixed(0)} veh/h) by destination compass sector from the off-ramps: ${[...bySector].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, offTotal)}`).join(', ')}`);
console.log(`Freeway-origin trips by destination street (top 10): ${[...byName].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${pct(v, offTotal)}`).join(', ')}`);

console.log('\nSurface gate targets (PM peak, veh/h) vs count data');
console.log('gate  street       class        dir  target_in target_out  kind        data/source');
for (const g of [...gates].sort((a, b) => b.inT[lastPeriod] + b.outT[lastPeriod] - a.inT[lastPeriod] - a.outT[lastPeriod])) {
  console.log(`${String(g.id).padEnd(5)} ${(g.street ?? '-').padEnd(12)} ${g.cls.padEnd(12)} ${String(Math.round(g.deg)).padStart(3)}  ${g.inT[lastPeriod].toFixed(0).padStart(9)} ${g.outT[lastPeriod].toFixed(0).padStart(10)}  ${g.kind.padEnd(11)} ${g.source}${g.adt ? ` ADT ${Math.round(g.adt)}` : ''}`);
}
for (const c of tmcs) {
  console.log(`\nTMC ${c.id} legs (PM peak hour, avg): leg entering leaving`);
  for (const [l, v] of Object.entries(c.legs)) console.log(`  ${l}: ${v.entering.toFixed(0)} ${v.leaving.toFixed(0)}`);
}
// Accounting check (PM peak): modeled flow at each surface gate (origin = enters the model, destination = leaves it) against its target, and ramp totals against ADT x K.
{
  const pm = outPeriods.find((q) => q.id === lastPeriod)!.flows.filter((q) => !q.mode);
  const mi = new Map<number, number>(), mo = new Map<number, number>();
  for (const fl of pm) { mi.set(fl.origin, (mi.get(fl.origin) ?? 0) + fl.vehPerHour); mo.set(fl.destination, (mo.get(fl.destination) ?? 0) + fl.vehPerHour); }
  const kinds = new Map<string, { tIn: number; mIn: number; tOut: number; mOut: number; n: number }>();
  for (const g of gates) { const r = kinds.get(g.kind) ?? kinds.set(g.kind, { tIn: 0, mIn: 0, tOut: 0, mOut: 0, n: 0 }).get(g.kind)!; r.tIn += g.inT[lastPeriod]; r.mIn += mi.get(g.id) ?? 0; r.tOut += g.outT[lastPeriod]; r.mOut += mo.get(g.id) ?? 0; r.n++; }
  console.log('\nGate accounting, PM peak (veh/h): kind, gates, target in / modeled in, target out / modeled out');
  for (const [k, r] of kinds) console.log(`  ${k.padEnd(11)} ${String(r.n).padStart(3)}  in ${r.tIn.toFixed(0).padStart(6)} / ${r.mIn.toFixed(0).padStart(6)}  out ${r.tOut.toFixed(0).padStart(6)} / ${r.mOut.toFixed(0).padStart(6)}`);
  console.log('Counted gates (DATA, DATA(adt)): gate street target_in modeled_in ratio | target_out modeled_out ratio');
  for (const g of gates.filter((q) => q.kind !== 'ASSUMPTION').sort((a, b) => b.inT[lastPeriod] + b.outT[lastPeriod] - a.inT[lastPeriod] - a.outT[lastPeriod])) {
    const ti = g.inT[lastPeriod], to = g.outT[lastPeriod], i = mi.get(g.id) ?? 0, o = mo.get(g.id) ?? 0;
    console.log(`  ${String(g.id).padEnd(5)} ${(g.street ?? '-').padEnd(10)} ${ti.toFixed(0).padStart(5)} ${i.toFixed(0).padStart(5)} ${ti ? (i / ti).toFixed(2) : '-'} | ${to.toFixed(0).padStart(5)} ${o.toFixed(0).padStart(5)} ${to ? (o / to).toFixed(2) : '-'}`);
  }
  const expOff = ramps.filter((r) => r.kind === 'off').reduce((a, r) => a + (rampVol.get(r)!.adt * rampK * pf[lastPeriod].volume), 0);
  const expOn = ramps.filter((r) => r.kind === 'on').reduce((a, r) => a + (rampVol.get(r)!.adt * rampK * pf[lastPeriod].volume), 0);
  const fwIn = [...fwGates].reduce((a, g) => a + (mi.get(g.id) ?? 0), 0), fwOut = [...fwGates].reduce((a, g) => a + (mo.get(g.id) ?? 0), 0);
  console.log(`Ramp totals, PM: modeled off-ramp trips (mainline gate origin) ${fwIn.toFixed(0)} vs sum of off-ramp ADT x K ${expOff.toFixed(0)}; on-ramp trips ${fwOut.toFixed(0)} vs ${expOn.toFixed(0)}`);
  const nodeMi = [...mi].filter(([id]) => !gates.some((g) => g.id === id) && !fwGates.some((g) => g.id === id)).reduce((a, [, v]) => a + v, 0);
  console.log(`Origins at local nodes ${nodeMi.toFixed(0)} veh/h`);
}
const byStreet = new Map<string, number>();
for (const g of gates) byStreet.set(g.street ?? 'unnamed', (byStreet.get(g.street ?? 'unnamed') ?? 0) + g.inT[lastPeriod] + g.outT[lastPeriod]);
console.log('\nPM surface-gate two-way volume by street:', [...byStreet].map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
