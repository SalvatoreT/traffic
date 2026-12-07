// Caltrans PeMS Data Clearinghouse files into per-station hourly volumes by demand period. Pure functions, no I/O.
// Station metadata: tab-separated text with a header line (ID, Fwy, Dir, District, County, City, State_PM, Abs_PM, Latitude, Longitude, Length, Type, Lanes, Name, ...).
// Station hour: comma-separated lines without a header: timestamp (MM/DD/YYYY HH:MM:SS), station, district, route, direction, lane type, station length, samples, % observed,
// total flow, avg occupancy, avg speed, then five columns per lane. Sources and checks: [CaltransPeMS] in the change add-pems-detector-volumes.

export interface StationMeta {
  id: number;
  route: number;
  dir: string;
  laneType: string;
  lanes: number | null;
  name: string;
  absPm: number | null;
  lat: number;
  lon: number;
  county: string;
  city: string;
}

export interface StationHourRow {
  date: string;
  hour: number;
  station: number;
  route: number;
  dir: string;
  laneType: string;
  pctObserved: number | null;
  flow: number | null;
}

export interface PemsCfg {
  routes: number[];
  laneTypes: string[];
  padDeg: number;
  periodHours: Record<string, number[]>;
  weekdays: number[];
  minObservedPct: number;
  minDays: number;
  matchM: number;
  excludeDates?: string[];
}

export type Bbox = [number, number, number, number];

const fail = (file: string, line: number, msg: string): never => {
  throw new Error(`${file}:${line}: ${msg}`);
};

const num = (s: string): number | null => {
  const t = s.trim();
  if (t === '') return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
};

export function parseMetadata(text: string, file: string): StationMeta[] {
  const lines = text.split(/\r?\n/);
  const head = (lines[0] ?? '').split('\t').map((h) => h.trim().toLowerCase());
  const col = (name: string): number => head.indexOf(name.toLowerCase());
  const need = ['id', 'fwy', 'dir', 'latitude', 'longitude', 'type'];
  for (const n of need) if (col(n) < 0) fail(file, 1, `metadata header lacks column ${n}`);
  const c = { id: col('id'), fwy: col('fwy'), dir: col('dir'), lat: col('latitude'), lon: col('longitude'), type: col('type'), lanes: col('lanes'), name: col('name'), pm: col('abs_pm'), county: col('county'), city: col('city') };
  const out: StationMeta[] = [];
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '') continue;
    const f = lines[i].split('\t');
    if (f.length < head.length - 1) fail(file, i + 1, `expected ${head.length} tab-separated columns, found ${f.length}`);
    const id = num(f[c.id] ?? ''), route = num(f[c.fwy] ?? '');
    if (id === null || route === null) fail(file, i + 1, 'station ID or Fwy is not a number');
    const lat = num(f[c.lat] ?? ''), lon = num(f[c.lon] ?? '');
    if (lat === null || lon === null) continue;
    out.push({
      id: id!, route: route!, dir: (f[c.dir] ?? '').trim(), laneType: (f[c.type] ?? '').trim(), lanes: c.lanes >= 0 ? num(f[c.lanes] ?? '') : null,
      name: c.name >= 0 ? (f[c.name] ?? '').trim() : '', absPm: c.pm >= 0 ? num(f[c.pm] ?? '') : null, lat, lon,
      county: c.county >= 0 ? (f[c.county] ?? '').trim() : '', city: c.city >= 0 ? (f[c.city] ?? '').trim() : '',
    });
  }
  return out;
}

/** Date in the file name `..._YYYY_MM_DD.txt`, as YYYY-MM-DD, or null. */
export function metadataDate(file: string): string | null {
  const m = file.match(/(\d{4})_(\d{2})_(\d{2})(?:\.[a-z]+)*$/i);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/** Month `YYYY-MM` in a station-hour file name `..._YYYY_MM.txt.gz`, or null. */
export function stationHourMonth(file: string): string | null {
  const m = file.match(/station_hour_(\d{4})_(\d{2})\.txt(?:\.gz)?$/i);
  return m ? `${m[1]}-${m[2]}` : null;
}

const lastDay = (month: string): string => {
  const [y, m] = month.split('-').map(Number);
  return `${month}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
};

/** Design decision 2: the latest metadata file dated on or before the month's last day, else the earliest one. Files without a date in the name are ignored. */
export function pickMetadata<T extends { name: string }>(files: T[], month: string): T | null {
  const dated = files.map((f) => ({ f, d: metadataDate(f.name) })).filter((x): x is { f: T; d: string } => x.d !== null).sort((a, b) => a.d.localeCompare(b.d));
  if (!dated.length) return null;
  const end = lastDay(month);
  const before = dated.filter((x) => x.d <= end);
  return (before.length ? before[before.length - 1] : dated[0]).f;
}

export function selectStations(meta: StationMeta[], bbox: Bbox, cfg: Pick<PemsCfg, 'routes' | 'laneTypes' | 'padDeg'>): Map<number, StationMeta> {
  const [w, s, e, n] = bbox, p = cfg.padDeg;
  const out = new Map<number, StationMeta>();
  for (const m of meta) {
    if (m.lon < w - p || m.lon > e + p || m.lat < s - p || m.lat > n + p) continue;
    if (!cfg.routes.includes(m.route) || !cfg.laneTypes.includes(m.laneType)) continue;
    out.set(m.id, m);
  }
  return out;
}

const pad2 = (v: number) => String(v).padStart(2, '0');
const key = (y: number, m: number, d: number) => `${y}-${pad2(m)}-${pad2(d)}`;

/** ISO weekday, Monday = 1 to Sunday = 7, of a YYYY-MM-DD date. */
export function isoWeekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 ? 7 : w;
}

const nthWeekday = (y: number, m: number, iso: number, n: number): number => {
  const first = isoWeekday(key(y, m, 1));
  return 1 + ((iso - first + 7) % 7) + 7 * (n - 1);
};
const lastWeekday = (y: number, m: number, iso: number): number => {
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const w = isoWeekday(key(y, m, days));
  return days - ((w - iso + 7) % 7);
};

const shift = (y: number, m: number, d: number, by: number): string => {
  const t = new Date(Date.UTC(y, m - 1, d + by));
  return key(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
};
const observed = (y: number, m: number, d: number): string => {
  const w = isoWeekday(key(y, m, d));
  return w === 6 ? shift(y, m, d, -1) : w === 7 ? shift(y, m, d, 1) : key(y, m, d);
};

/** US federal holidays (5 U.S.C. 6103) by observed date: a Saturday holiday is observed on Friday, a Sunday holiday on Monday. Includes the observed date of the next New Year's Day when it falls in `year`. */
export function federalHolidays(year: number): Set<string> {
  const set = new Set<string>();
  const add = (y: number, m: number, d: number) => set.add(observed(y, m, d));
  add(year, 1, 1);
  add(year + 1, 1, 1);
  add(year, 1, nthWeekday(year, 1, 1, 3));
  add(year, 2, nthWeekday(year, 2, 1, 3));
  add(year, 5, lastWeekday(year, 5, 1));
  if (year >= 2021) add(year, 6, 19);
  add(year, 7, 4);
  add(year, 9, nthWeekday(year, 9, 1, 1));
  add(year, 10, nthWeekday(year, 10, 1, 2));
  add(year, 11, 11);
  add(year, 11, nthWeekday(year, 11, 4, 4));
  add(year, 12, 25);
  return set;
}

export function isFederalHoliday(date: string): boolean {
  const y = Number(date.slice(0, 4));
  return federalHolidays(y).has(date) || federalHolidays(y - 1).has(date);
}

const MIN_COLS = 12;

/** One station-hour line; throws with file name and line number when the line does not fit the format. */
export function parseStationHourLine(line: string, file: string, lineNo: number): StationHourRow {
  const f = line.split(',');
  if (f.length < MIN_COLS) return fail(file, lineNo, `expected at least ${MIN_COLS} comma-separated columns, found ${f.length}`);
  const t = f[0].trim().match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):\d{2}:\d{2}$/);
  if (!t) return fail(file, lineNo, `timestamp "${f[0]}" is not MM/DD/YYYY HH:MM:SS`);
  const station = num(f[1]), route = num(f[3]);
  if (station === null || route === null) return fail(file, lineNo, 'station or route is not a number');
  const pct = num(f[8]), flow = num(f[9]);
  if (f[8].trim() !== '' && pct === null) return fail(file, lineNo, `% observed "${f[8]}" is not a number`);
  if (f[9].trim() !== '' && flow === null) return fail(file, lineNo, `total flow "${f[9]}" is not a number`);
  return { date: `${t[3]}-${t[1]}-${t[2]}`, hour: Number(t[4]), station: station!, route: route!, dir: f[4].trim(), laneType: f[5].trim(), pctObserved: pct, flow };
}

export const isStationHourHeader = (line: string): boolean => /^timestamp\b/i.test(line.trim());

export interface PeriodStat { mean: number | null; median: number | null; sd: number | null; days: number }
export interface DropCounts { weekday: number; holiday: number; excluded: number }
export interface StationDrops { lowObserved: number; noFlow: number; incompletePeriod: Record<string, number> }

export interface StationResult {
  id: number;
  periods: Record<string, PeriodStat>;
  profile: (number | null)[] | null;
  drops: StationDrops;
}

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const sampleSd = (a: number[]) => {
  if (a.length < 2) return null;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
};

/** Collects valid station-hours of kept days, then reduces them to per-period statistics. */
export class PemsAccumulator {
  private flows = new Map<number, Map<string, (number | null)[]>>();
  private drops = new Map<number, StationDrops>();
  readonly days: DropCounts = { weekday: 0, holiday: 0, excluded: 0 };
  private seen = new Map<string, 'weekday' | 'holiday' | 'excluded' | 'kept'>();
  private keptDates = new Set<string>();
  private readonly exclude: Set<string>;

  constructor(private readonly cfg: PemsCfg) {
    this.exclude = new Set(cfg.excludeDates ?? []);
  }

  private dayStatus(date: string): 'weekday' | 'holiday' | 'excluded' | 'kept' {
    let s = this.seen.get(date);
    if (s) return s;
    s = this.exclude.has(date) ? 'excluded' : isFederalHoliday(date) ? 'holiday' : !this.cfg.weekdays.includes(isoWeekday(date)) ? 'weekday' : 'kept';
    this.seen.set(date, s);
    if (s !== 'kept') this.days[s]++;
    else this.keptDates.add(date);
    return s;
  }

  add(r: StationHourRow): void {
    if (this.dayStatus(r.date) !== 'kept') return;
    let d = this.drops.get(r.station);
    if (!d) this.drops.set(r.station, (d = { lowObserved: 0, noFlow: 0, incompletePeriod: {} }));
    if (r.flow === null) { d.noFlow++; return; }
    if (r.pctObserved === null || r.pctObserved < this.cfg.minObservedPct) { d.lowObserved++; return; }
    let st = this.flows.get(r.station);
    if (!st) this.flows.set(r.station, (st = new Map()));
    let day = st.get(r.date);
    if (!day) st.set(r.date, (day = new Array<number | null>(24).fill(null)));
    day[r.hour] = r.flow;
  }

  get keptDays(): number { return this.keptDates.size; }

  result(id: number): StationResult {
    const st = this.flows.get(id) ?? new Map<string, (number | null)[]>();
    const drops = this.drops.get(id) ?? { lowObserved: 0, noFlow: 0, incompletePeriod: {} };
    const periods: Record<string, PeriodStat> = {};
    for (const [p, hours] of Object.entries(this.cfg.periodHours)) {
      const rates: number[] = [];
      let incomplete = 0;
      for (const day of st.values()) {
        const v = hours.map((h) => day[h]);
        if (v.some((x) => x === null || x === undefined)) { if (v.some((x) => x !== null && x !== undefined)) incomplete++; continue; }
        rates.push(mean(v as number[]));
      }
      drops.incompletePeriod[p] = incomplete;
      periods[p] = rates.length >= this.cfg.minDays ? { mean: mean(rates), median: median(rates), sd: sampleSd(rates), days: rates.length } : { mean: null, median: null, sd: null, days: rates.length };
    }
    let profile: (number | null)[] | null = null;
    if (st.size) {
      profile = [];
      for (let h = 0; h < 24; h++) {
        const v = [...st.values()].map((d) => d[h]).filter((x): x is number => x !== null && x !== undefined);
        profile.push(v.length ? mean(v) : null);
      }
    }
    return { id, periods, profile, drops };
  }
}

/** Network meters from lat/lon, the same flat-earth projection the demand build uses (`toXY` in tools/build-demand.ts). */
export function makeToXY(origin: { lat: number; lon: number }): (lat: number, lon: number) => [number, number] {
  const M_LAT = 110540;
  const mLon = 111320 * Math.cos((origin.lat * Math.PI) / 180);
  return (lat, lon) => [(lon - origin.lon) * mLon, (lat - origin.lat) * M_LAT];
}

export interface MatchLink { id: number; geometry: [number, number][] }
export interface LinkMatch { linkId: number; distM: number }

const segDist = (p: [number, number], a: [number, number], b: [number, number]): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

/** Nearest link to a point (network meters), by distance to the link's polyline, within `maxM`; ties go to the lower link id. */
export function nearestLink(p: [number, number], links: MatchLink[], maxM: number): LinkMatch | null {
  let best: LinkMatch | null = null;
  for (const l of links) {
    let d = Infinity;
    for (let i = 0; i + 1 < l.geometry.length; i++) d = Math.min(d, segDist(p, l.geometry[i], l.geometry[i + 1]));
    if (l.geometry.length === 1) d = Math.hypot(p[0] - l.geometry[0][0], p[1] - l.geometry[0][1]);
    if (d <= maxM && (!best || d < best.distM || (d === best.distM && l.id < best.linkId))) best = { linkId: l.id, distM: d };
  }
  return best;
}
