import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { fitPeriod, type FitConfig, type Station } from './lib/demand-fit';
import { cachedNumbers, cacheKey } from './lib/fit-cache';
import { DEFAULT_FIT } from './lib/fit-counts';

const nodes = [0, 1, 2, 3].map((id) => ({ id, x: id * 100, y: 0, control: 'uncontrolled' }));
const road = (id: number, from: number, to: number, name: string) => ({ id, from, to, name, class: 'primary', speedLimit: 10, length: 100 });
const links = [road(0, 0, 1, 'Alpha St'), road(1, 3, 1, 'Beta St'), road(2, 1, 2, 'Gamma St')];
const flows = [{ origin: 0, destination: 2, vehPerHour: 100 }, { origin: 3, destination: 2, vehPerHour: 100 }];
const base: FitConfig = { fit: DEFAULT_FIT, draws: 1, dispersion: 0, guard: { enabled: false, weight: 0, excessShare: 0, capacity: { uncontrolled: { perLane: 100, source: 'fixture' } } }, gatePrior: { tolerancePct: 0, weight: 10, gateIds: [0, 2, 3] } };
const count: Station = { id: 'link2', label: 'Gamma St', kind: 'count', basis: 'test', records: [], links: [2], target: { pm: 300 }, weight: 1, tolPct: 15 };
const measured = { pm: { runs: 1, source: 'test', hits: {}, trips: {}, stations: { runs: 1, source: 'test', hits: { link2: { '0>2': 10 } }, trips: { '0>2': 10, '3>2': 10 } } } };
const cfg: FitConfig = { ...base, through: { targets: [], inStudy: new Set<number>(), measured, priorTrips: 5, measuredStations: 'all' } as never };
const run = () => fitPeriod('pm', flows, ['through', 'through'], [count], nodes, links, [], cfg);

describe('static fit cache', () => {
  afterEach(() => { delete process.env.TRAFFIC_FIT_CACHE; });

  it('returns the numbers it stored bit for bit', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fit-cache-'));
    const value = { volume: [1 / 3, -0, NaN, Infinity, 1e-300], totals: { through: { start: 0.1, afterFit: 0.2, final: 0.30000000000000004 } } };
    const first = cachedNumbers(dir, ['k'], () => value);
    const second = cachedNumbers<typeof value>(dir, ['k'], () => { throw new Error('not cached'); });
    expect(first).toEqual(value);
    expect(second.volume.map((v) => Object.is(v, -0) ? '-0' : String(v))).toEqual(value.volume.map((v) => Object.is(v, -0) ? '-0' : String(v)));
    expect(second.totals).toEqual(value.totals);
  });

  it('keys on every input, sets, maps and the sign of zero included', () => {
    expect(cacheKey([new Set([1])])).not.toBe(cacheKey([new Set([2])]));
    expect(cacheKey([new Map([[1, 'a']])])).not.toBe(cacheKey([new Map([[1, 'b']])]));
    expect(cacheKey([0])).not.toBe(cacheKey([-0]));
    expect(cacheKey([NaN])).not.toBe(cacheKey([Infinity]));
    expect(cacheKey([{ a: undefined }])).not.toBe(cacheKey([{}]));
    expect(cacheKey([Float32Array.of(1)])).not.toBe(cacheKey([Float64Array.of(1)]));
    expect(cacheKey(['#1'])).not.toBe(cacheKey([1]));
  });

  it('gives the fit the same result from the cache as without it', () => {
    const plain = run();
    process.env.TRAFFIC_FIT_CACHE = mkdtempSync(join(tmpdir(), 'fit-cache-'));
    const stored = run();
    expect(readdirSync(process.env.TRAFFIC_FIT_CACHE)).toHaveLength(1);
    const read = run();
    expect(plain.gatePrior).toBeDefined();
    for (const r of [stored, read]) {
      expect(r.volume).toEqual(plain.volume);
      expect(r.gatePrior).toEqual(plain.gatePrior);
    }
  });
});
