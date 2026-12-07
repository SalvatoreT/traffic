// Converts Caltrans PeMS District 4 files (station metadata, station-hour) into per-station hourly volumes by demand period.
// Usage: npx tsx tools/pems.ts [area]. Reads data/demand/<area>.pems.json and, read-only, the area's demand config (bbox, network, freeway class).
// Reads files a person downloaded; never reads credentials.
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { createGunzip, gunzipSync } from 'node:zlib';
import { deriveRamps } from './lib/ramps';
import {
  type LinkMatch, type PemsCfg, type StationMeta, type StationResult, PemsAccumulator, isStationHourHeader, makeToXY, nearestLink,
  parseMetadata, parseStationHourLine, pickMetadata, selectStations, stationHourMonth,
} from './lib/pems';

const area = process.argv[2] ?? 'rockridge';
const pemsPath = `data/demand/${area}.pems.json`;
if (!existsSync(pemsPath)) throw new Error(`${pemsPath} does not exist`);
const pc = JSON.parse(readFileSync(pemsPath, 'utf8')) as PemsCfg & { demandConfig: string; dir: string; out: string; report: string; months: string[] };
const cfg = JSON.parse(readFileSync(pc.demandConfig, 'utf8'));
if (!existsSync(pc.dir)) throw new Error(`${pc.dir} does not exist: download the District 4 files from the PeMS Data Clearinghouse first (data/demand/README.md)`);

const readText = (path: string) => (path.endsWith('.gz') ? gunzipSync(readFileSync(path)).toString('utf8') : readFileSync(path, 'utf8'));
const files = readdirSync(pc.dir).sort();
const metaFiles = files.filter((f) => /^d\d+_text_meta_.*\.txt(\.gz)?$/i.test(f)).map((name) => ({ name }));
const hourFiles = files.map((name) => ({ name, month: stationHourMonth(name) })).filter((f): f is { name: string; month: string } => f.month !== null && (pc.months.length === 0 || pc.months.includes(f.month)));
if (!metaFiles.length) throw new Error(`no d04_text_meta_*.txt file in ${pc.dir}`);
if (!hourFiles.length) throw new Error(`no d04_text_station_hour_YYYY_MM.txt.gz file in ${pc.dir}${pc.months.length ? ` for months ${pc.months.join(', ')}` : ''}`);

const acc = new PemsAccumulator(pc);
const metaOf = new Map<number, StationMeta>();
const monthsOf = new Map<number, string[]>();
const bbox = cfg.bbox as [number, number, number, number];

for (const hf of hourFiles) {
  const mf = pickMetadata(metaFiles, hf.month)!;
  const sel = selectStations(parseMetadata(readText(join(pc.dir, mf.name)), mf.name), bbox, pc);
  for (const [id, m] of sel) { metaOf.set(id, m); (monthsOf.get(id) ?? monthsOf.set(id, []).get(id)!).push(hf.month); }
  console.log(`${hf.name}: ${sel.size} stations from ${mf.name}`);
  const input = hf.name.endsWith('.gz') ? createReadStream(join(pc.dir, hf.name)).pipe(createGunzip()) : createReadStream(join(pc.dir, hf.name));
  let n = 0;
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    n++;
    if (line.trim() === '') continue;
    if (n === 1 && isStationHourHeader(line)) continue;
    const r = parseStationHourLine(line, hf.name, n);
    const m = sel.get(r.station);
    if (!m || m.laneType !== r.laneType) continue;
    acc.add(r);
  }
}

const net = JSON.parse(readFileSync(cfg.network, 'utf8'));
const toXY = makeToXY(net.origin);
const freeway = new Set<string>([(cfg.freewayClasses ?? ['motorway'])[0]]);
const ramps = deriveRamps(net.nodes, net.links, freeway, {});
const linkById = new Map<number, { id: number; geometry: [number, number][] }>();
for (const l of net.links) if (freeway.has(l.class)) linkById.set(l.id, { id: l.id, geometry: l.geometry });
const rampOfLink = new Map<number, string>();
for (const r of ramps) for (const id of r.links) rampOfLink.set(id, r.id);
const rampLinks = (kind: 'on' | 'off') => ramps.filter((r) => r.kind === kind).flatMap((r) => r.links).map((id) => linkById.get(id)!);
const mainline = [...linkById.values()].filter((l) => !rampOfLink.has(l.id));

const stations = [...metaOf.values()].sort((a, b) => a.id - b.id).map((m) => {
  const res: StationResult = acc.result(m.id);
  const [x, y] = toXY(m.lat, m.lon);
  const cands = m.laneType === 'OR' ? rampLinks('on') : m.laneType === 'FR' ? rampLinks('off') : mainline;
  const hit: LinkMatch | null = nearestLink([x, y], cands, pc.matchM);
  return { ...m, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, months: monthsOf.get(m.id), match: hit && { linkId: hit.linkId, rampId: rampOfLink.get(hit.linkId) ?? null, distM: Math.round(hit.distM * 10) / 10 }, periods: res.periods, profile: res.profile, drops: res.drops };
});

const out = {
  area: cfg.area,
  source: 'Caltrans PeMS Data Clearinghouse, District 4 station metadata and station-hour files',
  settings: { routes: pc.routes, laneTypes: pc.laneTypes, padDeg: pc.padDeg, periodHours: pc.periodHours, weekdays: pc.weekdays, minObservedPct: pc.minObservedPct, minDays: pc.minDays, matchM: pc.matchM, excludeDates: pc.excludeDates ?? [] },
  files: hourFiles.map((f) => f.name),
  keptDays: acc.keptDays,
  droppedDays: acc.days,
  stations,
};
mkdirSync(dirname(pc.out), { recursive: true });
writeFileSync(pc.out, JSON.stringify(out, null, 1) + '\n');

const f0 = (v: number | null) => (v === null ? '-' : String(Math.round(v)));
const lines = [
  `# PeMS detector coverage: ${cfg.area}`,
  '',
  `Files: ${out.files.join(', ')}. Kept days: ${acc.keptDays}. Dropped days: ${acc.days.weekday} outside the weekdays, ${acc.days.holiday} federal holidays, ${acc.days.excluded} excluded.`,
  `Hourly rate = mean flow over the period's hours; a station-period needs ${pc.minDays} days (ASSUMPTION) with every hour at least ${pc.minObservedPct}% observed (ASSUMPTION). Match = nearest network link within ${pc.matchM} m (ASSUMPTION).`,
  '',
  `| Station | Route | Dir | Type | Name | Match | m | ${Object.keys(pc.periodHours).map((p) => `${p} mean (days)`).join(' | ')} | Hours dropped (low observed, no flow) |`,
  `| --- | --- | --- | --- | --- | --- | --- | ${Object.keys(pc.periodHours).map(() => '---').join(' | ')} | --- |`,
  ...stations.map((s) => `| ${s.id} | ${s.route} | ${s.dir} | ${s.laneType} | ${s.name.replace(/\|/g, '/')} | ${s.match ? (s.match.rampId ?? `link ${s.match.linkId}`) : 'none'} | ${s.match ? Math.round(s.match.distM) : '-'} | ${Object.keys(pc.periodHours).map((p) => `${f0(s.periods[p].mean)} (${s.periods[p].days})`).join(' | ')} | ${s.drops.lowObserved}, ${s.drops.noFlow} |`),
  '',
];
mkdirSync(dirname(pc.report), { recursive: true });
writeFileSync(pc.report, lines.join('\n'));
console.log(`${stations.length} stations -> ${pc.out}, ${pc.report}`);
