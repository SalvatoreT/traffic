import { describe, expect, it } from 'vitest';
import { PemsAccumulator, type PemsCfg, type StationHourRow, federalHolidays, isFederalHoliday, makeToXY, nearestLink, parseMetadata, parseStationHourLine, pickMetadata, selectStations } from './lib/pems';

const META = [
  'ID\tFwy\tDir\tDistrict\tCounty\tCity\tState_PM\tAbs_PM\tLatitude\tLongitude\tLength\tType\tLanes\tName\tUser_ID_1',
  '400001\t24\tE\t4\t1\t31\t3.1\t3.3\t37.842\t-122.25\t0.5\tOR\t1\tCLAREMONT ON\t',
  '400002\t24\tW\t4\t1\t31\t3.2\t3.4\t37.843\t-122.25\t0.5\tFR\t1\tCLAREMONT OFF\t',
  '400003\t580\tE\t4\t1\t31\t3.2\t3.4\t37.843\t-122.25\t0.5\tML\t3\tOTHER ROUTE\t',
  '400004\t24\tE\t4\t1\t31\t3.2\t3.4\t37.843\t-122.25\t0.5\tHV\t1\tHOV\t',
  '400005\t24\tE\t4\t1\t31\t9.9\t9.9\t38.5\t-121.0\t0.5\tML\t3\tFAR\t',
  '400006\t24\tE\t4\t1\t31\t3.0\t3.0\t37.8325\t-122.2945\t0.5\tML\t3\tJUST OUTSIDE BBOX\t',
].join('\n');
const bbox: [number, number, number, number] = [-122.2845, 37.8325, -122.22, 37.8605];
const cfg: PemsCfg = { routes: [24, 13], laneTypes: ['OR', 'FR', 'ML'], padDeg: 0.01, periodHours: { pm_peak: [16, 17] }, weekdays: [2, 3, 4], minObservedPct: 70, minDays: 3, matchM: 150 };

const row = (date: string, hour: number, flow: number | null, pct: number | null = 100, station = 400001): StationHourRow => ({ date, hour, station, route: 24, dir: 'E', laneType: 'OR', pctObserved: pct, flow });
const line = (ts: string, extra: Partial<Record<number, string>> = {}) => {
  const f = [ts, '400001', '4', '24', 'E', 'OR', '0.5', '120', '100', '450', '0.05', '55', '120', '450', '0.05', '55', '1'];
  for (const [i, v] of Object.entries(extra)) f[+i] = v!;
  return f.join(',');
};

describe('metadata and station selection', () => {
  const meta = parseMetadata(META, 'd04_text_meta_2024_03_01.txt');
  it('parses by header name', () => {
    expect(meta).toHaveLength(6);
    expect(meta[0]).toMatchObject({ id: 400001, route: 24, dir: 'E', laneType: 'OR', lanes: 1, name: 'CLAREMONT ON', absPm: 3.3 });
  });
  it('keeps stations in the padded bbox on the routes and lane types', () => {
    expect([...selectStations(meta, bbox, cfg).keys()]).toEqual([400001, 400002, 400006]);
    expect([...selectStations(meta, bbox, { ...cfg, padDeg: 0 }).keys()]).toEqual([400001, 400002]);
  });
  it('names the file and line of a short metadata row', () => {
    expect(() => parseMetadata(META + '\n400007\t24', 'meta.txt')).toThrow(/meta\.txt:8:/);
  });
  it('picks the latest file on or before the month end, else the earliest', () => {
    const f = ['d04_text_meta_2024_01_10.txt', 'd04_text_meta_2024_03_20.txt', 'd04_text_meta_2024_06_01.txt'].map((name) => ({ name }));
    expect(pickMetadata(f, '2024-03')!.name).toBe('d04_text_meta_2024_03_20.txt');
    expect(pickMetadata(f, '2024-05')!.name).toBe('d04_text_meta_2024_03_20.txt');
    expect(pickMetadata(f, '2023-12')!.name).toBe('d04_text_meta_2024_01_10.txt');
  });
});

describe('station-hour lines', () => {
  it('parses a line', () => {
    expect(parseStationHourLine(line('03/05/2024 16:00:00'), 'f.gz', 1)).toEqual({ date: '2024-03-05', hour: 16, station: 400001, route: 24, dir: 'E', laneType: 'OR', pctObserved: 100, flow: 450 });
  });
  it('names the file and line on too few columns or a bad timestamp', () => {
    expect(() => parseStationHourLine('03/05/2024 16:00:00,400001,4', 'd04_text_station_hour_2024_03.txt.gz', 42)).toThrow(/d04_text_station_hour_2024_03\.txt\.gz:42:/);
    expect(() => parseStationHourLine(line('2024-03-05 16:00'), 'f.gz', 7)).toThrow(/f\.gz:7:/);
  });
});

describe('holidays', () => {
  it('uses observed dates', () => {
    expect(federalHolidays(2024).has('2024-05-27')).toBe(true);
    expect(isFederalHoliday('2021-07-05')).toBe(true);
    expect(isFederalHoliday('2021-07-04')).toBe(false);
    expect(isFederalHoliday('2021-12-31')).toBe(true);
    expect(isFederalHoliday('2024-11-28')).toBe(true);
    expect(isFederalHoliday('2024-06-19')).toBe(true);
    expect(isFederalHoliday('2024-03-06')).toBe(false);
  });
});

describe('aggregation', () => {
  // 2024-03-05, 06, 07 are Tuesday to Thursday; 03-04 is a Monday.
  const days = ['2024-03-05', '2024-03-06', '2024-03-07'];
  it('averages the period hours per day, then across days', () => {
    const a = new PemsAccumulator(cfg);
    days.forEach((d, i) => { a.add(row(d, 16, 400 + 100 * i)); a.add(row(d, 17, 500 + 100 * i)); });
    const p = a.result(400001).periods.pm_peak;
    expect(p).toMatchObject({ mean: 550, median: 550, days: 3 });
    expect(p.sd).toBeCloseTo(100, 6);
  });
  it('drops weekend and Monday days, holidays and excluded dates, with counts', () => {
    const a = new PemsAccumulator({ ...cfg, excludeDates: ['2024-03-12'] });
    for (const d of ['2024-03-04', '2024-05-29', '2024-03-12', '2024-03-05']) { a.add(row(d, 16, 100)); a.add(row(d, 17, 100)); }
    a.add(row('2024-05-29', 16, 100));
    expect(a.days).toEqual({ weekday: 1, holiday: 0, excluded: 1 });
    a.add(row('2024-05-27', 16, 100));
    expect(a.days).toEqual({ weekday: 1, holiday: 1, excluded: 1 });
    const b = new PemsAccumulator(cfg);
    b.add(row('2024-07-04', 16, 1));
    b.add(row('2024-11-28', 16, 1));
    expect(b.days.holiday).toBe(2);
    expect(b.result(400001).periods.pm_peak.days).toBe(0);
  });
  it('drops station-hours below the observed share and counts them', () => {
    const a = new PemsAccumulator(cfg);
    days.forEach((d) => { a.add(row(d, 16, 400)); a.add(row(d, 17, 400)); });
    a.add(row('2024-03-12', 16, 9999, 40));
    a.add(row('2024-03-12', 17, 9999, 40));
    const r = a.result(400001);
    expect(r.periods.pm_peak).toMatchObject({ mean: 400, days: 3 });
    expect(r.drops.lowObserved).toBe(2);
  });
  it('leaves a day out when one hour of the period is missing', () => {
    const a = new PemsAccumulator(cfg);
    days.forEach((d) => { a.add(row(d, 16, 400)); a.add(row(d, 17, 400)); });
    a.add(row('2024-03-12', 16, 400));
    const r = a.result(400001);
    expect(r.periods.pm_peak.days).toBe(3);
    expect(r.drops.incompletePeriod.pm_peak).toBe(1);
  });
  it('gives no value below the minimum days but keeps the day count', () => {
    const a = new PemsAccumulator({ ...cfg, minDays: 10 });
    days.forEach((d) => { a.add(row(d, 16, 400)); a.add(row(d, 17, 400)); });
    expect(a.result(400001).periods.pm_peak).toEqual({ mean: null, median: null, sd: null, days: 3 });
  });
  it('builds the hour-of-day profile over kept days', () => {
    const a = new PemsAccumulator(cfg);
    days.forEach((d, i) => a.add(row(d, 8, 100 * (i + 1))));
    const pr = a.result(400001).profile!;
    expect(pr).toHaveLength(24);
    expect(pr[8]).toBe(200);
    expect(pr[9]).toBeNull();
  });
});

describe('ramp matching', () => {
  const toXY = makeToXY({ lat: 37.8465, lon: -122.25225 });
  const links = [
    { id: 5, geometry: [[0, 0], [100, 0]] as [number, number][] },
    { id: 6, geometry: [[0, 200], [100, 200]] as [number, number][] },
  ];
  it('matches by distance to the polyline within the limit', () => {
    expect(nearestLink([50, 60], links, 150)).toEqual({ linkId: 5, distM: 60 });
    expect(nearestLink([50, 160], links, 150)?.linkId).toBe(6);
    expect(nearestLink([50, 400], links, 150)).toBeNull();
    expect(nearestLink([150, 0], links, 150)?.distM).toBe(50);
  });
  it('projects with the demand build projection', () => {
    const [x, y] = toXY(37.8475, -122.25225);
    expect(x).toBe(0);
    expect(y).toBeCloseTo(110.54, 6);
  });
});
