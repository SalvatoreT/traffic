// Is a candidate model no worse than the baseline, beyond seed noise? Reads finished seed runs; runs no simulation (change noise-aware-keep-rule).
//   npm run keep-rule -- --baseline DIR[,DIR] --candidate DIR[,DIR] [--seeds 1-20] [--baseline-seeds 1-60] [--baseline-stations FILE] [--candidate-stations FILE] [--name NAME] [--out FILE]
// Each DIR holds seed runs on the shipped demand (assess.ts keeps them in target/assess-seeds/<minutes><suffix>), and DIR-cv those on the cross-validation demand.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { headlineSharesPass, readRuns, scoreStations, throughStats, type SeedRun, type StationFile } from './lib/assess';
import { writeFileAtomic } from './lib/atomic';
import { ALPHA, keepVerdict, RESAMPLES, testLine, type GateResult, type LineData } from './lib/keep-rule';
import { computeStability, stabilityRule } from './lib/verdict';

const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const fail = (m: string): never => { console.error(`keep-rule: ${m}`); process.exit(2); };
const root = resolve(import.meta.dirname, '..');
const area = arg('--area', 'rockridge')!;
const seedList = (spec: string): number[] => spec.split(',').flatMap((p) => { const m = p.match(/^(\d+)-(\d+)$/); return m ? Array.from({ length: +m[2] - +m[1] + 1 }, (_, i) => +m[1] + i) : [+p]; });
const json = (p: string) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const targets = json(`data/calibration/${area}.targets.json`);
const recency = json(`data/demand/${area}.config.json`).countFit?.recency as { referenceYear: number; recentYears: number } | undefined;
if (!recency) fail('the demand config has no recency rule, so there are no recent counts to score');
const PERIODS = ['pm_peak', 'am_peak'];
const short: Record<string, string> = { pm_peak: 'PM', am_peak: 'AM' };

interface Side { name: string; seeds: number[]; stations: StationFile; runs: Record<string, SeedRun[]>; id: string }
function side(name: 'baseline' | 'candidate'): Side {
  const dirs = (arg(`--${name}`) ?? fail(`give --${name} DIR[,DIR]`)).split(',').map((d) => resolve(root, d));
  const seeds = seedList(arg(`--${name}-seeds`, arg('--seeds', '1-20'))!);
  const runs: Record<string, SeedRun[]> = {}, ids: string[] = [];
  for (const view of ['', '-cv']) {
    const seen = new Set<string>();
    for (const p of PERIODS) {
      const found = dirs.flatMap((d) => readRuns(`${d}${view}`, area, p, seeds));
      const bad = found.find((r) => r.error || !r.run || !r.manifest);
      if (bad) fail(`${name}${view} ${p}: ${bad.error ?? `${bad.file} has no manifest`}`);
      const missing = seeds.filter((s) => found.filter((r) => r.seed === s).length !== 1);
      if (missing.length) fail(`${name}${view} ${p}: need exactly one run for each of seeds ${missing.join(', ')}`);
      for (const r of found) seen.add(`simulator ${r.manifest!.simulator.fingerprint!.slice(0, 12)}, network ${r.manifest!.inputs.network.sha256?.slice(0, 12)}, demand ${r.manifest!.inputs.demand.sha256?.slice(0, 12)}`);
      runs[p + view] = found.sort((a, b) => a.seed - b.seed).map((r) => r.run!);
    }
    if (seen.size !== 1) fail(`the ${name} runs${view} mix ${[...seen].join(' and ')}`);
    ids.push(`${view ? 'cross-validation' : 'shipped'}: ${[...seen][0]}`);
  }
  return { name, seeds, stations: json(arg(`--${name}-stations`, `data/demand/${area}.stations.json`)!), runs, id: ids.join('; ') };
}
const base = side('baseline'), cand = side('candidate');

const recent = (runs: SeedRun[], file: StationFile, period: string, held: boolean) => new Map(scoreStations(runs, file, period).cases.filter((c) => !c.dailyTotal && !c.derived && c.held === held && c.year != null && recency!.referenceYear - c.year <= recency!.recentYears).map((c) => [c.stationId, c]));
let leftOut = 0;
function line(period: string, held: boolean): LineData {
  const key = period + (held ? '-cv' : '');
  const b = recent(base.runs[key], base.stations, period, held), c = recent(cand.runs[key], cand.stations, period, held);
  const ids = [...b.keys()].filter((id) => c.has(id) && c.get(id)!.counted === b.get(id)!.counted);
  leftOut += b.size + c.size - 2 * ids.length;
  const flows = (runs: SeedRun[], file: StationFile) => runs.map((r) => { const m = recent([r], file, period, held); return ids.map((id) => m.get(id)?.modeled ?? NaN); });
  return { label: `${short[period]} recent ${held ? 'held out' : 'fitted'}`, stations: ids.map((id) => ({ id, label: b.get(id)!.label, counted: b.get(id)!.counted })), base: flows(base.runs[key], base.stations), cand: flows(cand.runs[key], cand.stations) };
}
const lines = PERIODS.flatMap((p) => [false, true].map((h) => testLine(line(p, h))));

const gates: GateResult[] = [];
const gate = (label: string, check: (s: Side) => boolean) => gates.push({ label, base: check(base), cand: check(cand) });
for (const p of PERIODS) gate(`${short[p]} stability (D16)`, (s) => computeStability(s.runs[p], stabilityRule(targets)).holds);
gate('PM headline shares (D5)', (s) => headlineSharesPass(s.runs.pm_peak, targets.selectLink ?? [], targets.acceptance?.headlineShareTolerancePoints ?? 10));
for (const p of PERIODS) gate(`${short[p]} whole-street traversals`, (s) => { const t = throughStats(s.runs[p], targets.selectLink ?? [], p); return t.length > 0 && t.every((x) => x.inside); });
const v = keepVerdict(lines, gates, { base: base.seeds.length, cand: cand.seeds.length });

const span = (s: number[]) => (s.length > 1 && s.every((x, i) => !i || x === s[i - 1] + 1) ? `${s[0]} to ${s[s.length - 1]}` : s.join(', '));
const pf = (x: boolean) => (x ? 'pass' : 'FAIL');
const f0 = (x: number) => Math.round(x), f1 = (x: number) => x.toFixed(1);
const L = [`# Keep rule: ${arg('--name', 'candidate')}`, '',
  `Generated by \`tools/keep-rule.ts\`. Counts are recent stations under GEH 5 on the mean flow of all seeds. A line is worse (or better) when a one-sided bootstrap test with ${RESAMPLES} resamples of whole runs gives p < ${ALPHA} [EfronTibshirani1993] [PhipsonSmyth2010].`, '',
  ...[base, cand].map((s) => `- ${s.name}: seeds ${span(s.seeds)}; ${s.id}`), ...(leftOut ? [`- ${leftOut} station entries exist on one side only, or with another count or split side, and are left out`] : []), '',
  '| Line | Stations | Baseline | Candidate | p worse | p better | Smallest drop that counts | Result |', '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...lines.map((l) => `| ${l.label} | ${l.n} | ${l.base} | ${l.cand} | ${l.pWorse.toFixed(3)} | ${l.pBetter.toFixed(3)} | ${l.criticalDrop ?? 'none'} | ${l.worse ? 'WORSE' : l.better ? 'better' : 'no different'} |`), '',
  '| Pass or fail line | Baseline | Candidate |', '| --- | --- | --- |', ...gates.map((g) => `| ${g.label} | ${pf(g.base)} | ${pf(g.cand)} |`), '',
  ...(lines.some((l) => l.flips.length) ? ['Stations that changed sides:', '', '| Line | Station | Counted | Baseline (GEH) | Candidate (GEH) | Change |', '| --- | --- | --- | --- | --- | --- |', ...lines.flatMap((l) => l.flips.map((q) => `| ${l.label} | ${q.label} | ${f0(q.counted)} | ${f0(q.base)} (${f1(q.baseGeh)}) | ${f0(q.cand)} (${f1(q.candGeh)}) | ${q.won ? 'gained' : 'lost'} |`)), ''] : []),
  `Verdict: **${v.verdict === 'keep' ? 'no worse than the baseline' : v.verdict === 'reject' ? 'worse than the baseline' : 'no verdict'}**.${v.reasons.length ? ` ${v.reasons.join('; ')}.` : ''} ${v.improved.length ? `Better beyond the noise: ${v.improved.join(', ')}.` : 'No line improved beyond the noise.'}`];
console.log(L.join('\n'));
const out = arg('--out');
if (out) writeFileAtomic(resolve(root, out), L.join('\n') + '\n');
