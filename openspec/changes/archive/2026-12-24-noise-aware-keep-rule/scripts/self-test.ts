// How often does the keep rule reject round 56 against itself, and what loss can it find? Splits the seeds at random into 20 and 20.
//   npx tsx openspec/changes/archive/2026-12-24-noise-aware-keep-rule/scripts/self-test.ts 21 60 400
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readRuns, scoreStations } from '../../../../../tools/lib/assess';
import { geh } from '../../../../../tools/lib/acceptance';
import { seededRandom, testLine, type LineData } from '../../../../../tools/lib/keep-rule';
const ROOT = resolve(import.meta.dirname, '../../../../..');
const [from, to, T] = [+process.argv[2], +process.argv[3], +process.argv[4]];
const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i);
const st = JSON.parse(readFileSync(ROOT + '/data/demand/rockridge.stations.json', 'utf8')), rec = JSON.parse(readFileSync(ROOT + '/data/demand/rockridge.config.json', 'utf8')).countFit.recency;
const dirs = (v: string) => [`${ROOT}/target/assess-seeds/60r56-c${v}`, `${ROOT}/target/assess-seeds/60r57-base${v}`, `${ROOT}/target/assess-seeds/60r57-base-b${v}`];
const out: any = {};
for (const [p, held] of [['pm_peak', false], ['pm_peak', true], ['am_peak', false], ['am_peak', true]] as const) {
  const runs = dirs(held ? '-cv' : '').flatMap((d) => readRuns(d, 'rockridge', p, seeds)).map((r) => r.run!);
  if (runs.length !== seeds.length) throw new Error(`${p} ${held}: ${runs.length}`);
  const sel = (r: any[]) => scoreStations(r, st, p).cases.filter((c) => !c.dailyTotal && !c.derived && c.held === held && c.year != null && rec.referenceYear - c.year <= rec.recentYears);
  const cs = sel(runs), stations = cs.map((c) => ({ id: c.stationId, label: c.label, counted: c.counted })), flows = runs.map((r) => sel([r]).map((c) => c.modeled));
  const rnd = seededRandom(7), ok = cs.map((c, i) => i).filter((i) => cs[i].geh < 5), key = `${p} ${held ? 'held' : 'fit'}`;
  const pick = () => { const o = flows.map((_, i) => i); for (let k = 0; k < o.length - 1; k++) { const j = k + Math.floor(rnd() * (o.length - k)); [o[k], o[j]] = [o[j], o[k]]; } return [o.slice(0, 20), o.slice(20, 40)]; };
  const r: any = { score: `${cs.filter((c) => c.geh < 5).length}/${cs.length}`, self: [] as boolean[], fell: 0, crit: {} as any, power: {} as any };
  for (let t = 0; t < T; t++) {
    const [a, b] = pick(), base = a.map((i) => flows[i]), cand = b.map((i) => flows[i]);
    const z = testLine({ label: key, stations, base, cand }, 500, 0.05, t + 1);
    r.self.push(z.worse); if (z.cand < z.base) r.fell++; r.crit[z.criticalDrop ?? 'none'] = (r.crit[z.criticalDrop ?? 'none'] ?? 0) + 1;
    if (t < T / 3) for (const k of [1, 2, 3, 4, 6]) {
      const hit = [...ok].sort(() => rnd() - 0.5).slice(0, k), add = new Float64Array(stations.length);
      for (const i of hit) { let m = cs[i].counted; while (geh(m, cs[i].counted) < 7) m++; add[i] = m - cs[i].modeled; }
      if (testLine({ label: key, stations, base, cand: cand.map((q) => q.map((x, i) => x + add[i])) }, 500, 0.05, t + 1).worse) r.power[k] = (r.power[k] ?? 0) + 1;
    }
  }
  for (const k of Object.keys(r.power)) r.power[k] = Math.round((100 * r.power[k]) / Math.ceil(T / 3));
  out[key] = r;
}
const any = Array.from({ length: T }, (_, t) => Object.values<any>(out).some((r) => r.self[t])).filter(Boolean).length;
for (const [k, r] of Object.entries<any>(out)) console.log(k, r.score, `fell ${Math.round((100 * r.fell) / T)}%`, `self-reject ${(100 * r.self.filter(Boolean).length / T).toFixed(1)}%`, 'critical', JSON.stringify(r.crit), 'power% by stations truly lost', JSON.stringify(r.power));
console.log(`any line rejects: ${(100 * any / T).toFixed(1)}% of ${T} splits, seeds ${from}-${to}`);
