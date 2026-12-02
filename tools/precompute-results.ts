// Precomputes the finished hour of every published proposal, for each demand period, so a shared link opens already at the end of the run.
//   npm run data:results [-- --area rockridge] [--periods pm_peak,am_peak,midday] [--only <proposal id or key>] [--baselines-only] [--force] [--jobs N]
// `--baselines-only` runs just today's traffic per period for baseline-intents.json and leaves the proposals' results and index.json alone.
// Needs the WASM build (`npm run wasm`): the runs use the same simulator code the app runs. Writes public/data/results/<area>/<key>.json
// and an index.json beside them, and baseline-intents.json (today's traffic by reason, for the Assumptions tab). A file is reused when its network hash, demand hash and simulator fingerprint match the current ones.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { resolve, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import type { AreaEntry, Demand, Intervention, Network } from '../src/types';
import { decodeScenario } from '../src/lib/hash';
import { straightenJunctionEnds } from '../src/lib/junctionends';
import { hashText, linkHash, parseProposals, proposalsUrl } from '../src/lib/proposals';
import { RESULT_SEED, RESULT_VERSION, canonicalItems, encodeStats, parseResult, resultKey, type StoredIndex, type StoredIndexEntry, type StoredResult } from '../src/lib/stored-results';
import { RUN_SECONDS } from '../src/lib/run';
import { BASELINE_INTENTS_VERSION, encodeBaselinePeriod, parseBaselineIntents, type BaselineIntents } from '../src/lib/baseline-intents';
import { loadEngine, runHour, type HourStats } from './lib/run-result';
import { traceThroughHour, type TracedHour } from './lib/corridor-trace';
import { assignCorridors, corridorCfgOf, corridorPeriod, isLocalLink } from './lib/cut-corridors';
import { summarizeEnds } from './lib/intent-ends';
import { deriveApproachGroups, groupOfNode, type ApproachGroupsCfg } from './lib/approach-groups';
import { writeFileAtomic } from './lib/atomic';

const root = resolve(import.meta.dirname, '..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (k: string) => process.argv.includes(k);

interface Job { key: string | null; period: string; interventions: Intervention[]; /** A traced run of today's traffic for the corridor table; it also gives the baseline's figures. */ trace?: boolean }
interface Payload { network: string; demand: string }

if (!isMainThread) {
  const { network, demand } = workerData as Payload;
  const e = await loadEngine();
  const links = (JSON.parse(network) as Network).links;
  parentPort!.on('message', (j: Job | null) => {
    if (!j) process.exit(0);
    const t0 = Date.now();
    if (j.trace) {
      const traced = traceThroughHour(e, network, demand, j.period, (l) => isLocalLink(links[l]));
      parentPort!.postMessage({ job: j, traced, stats: traced.stats, ms: Date.now() - t0 });
      return;
    }
    const s = runHour(e, network, demand, j.period, j.interventions);
    const stats = { metrics: s.metrics, linkStats: s.linkStats, intentLinks: s.intentLinks, intentTrips: s.intentTrips };
    parentPort!.postMessage({ job: j, stats, ms: Date.now() - t0 });
  });
  parentPort!.postMessage(null);
  await new Promise(() => {});
}

const area = arg('--area', 'rockridge');
const jobsN = Math.max(1, Number(arg('--jobs', String(availableParallelism() - 1))));
const only = process.argv.includes('--only') ? arg('--only', '') : null;
const force = flag('--force');
const baselinesOnly = flag('--baselines-only');
const dataDir = resolve(root, 'public/data');
const outDir = join(dataDir, 'results', area);

const entry = (JSON.parse(readFileSync(join(dataDir, 'areas.json'), 'utf8')) as AreaEntry[]).find((a) => a.id === area);
if (!entry) throw new Error(`No area ${area} in public/data/areas.json`);
const file = (u: string) => join(dataDir, u.replace(/^\/data\//, ''));
const networkText = readFileSync(file(entry.network), 'utf8');
const demandText = readFileSync(file(entry.demand), 'utf8');
const network = JSON.parse(networkText) as Network;
const demand = JSON.parse(demandText) as Demand;
const simNetwork = (() => { const { network: n, changed } = straightenJunctionEnds(network); return changed > 0 ? JSON.stringify(n) : networkText; })();
const periods = arg('--periods', demand.periods.map((p) => p.id).join(',')).split(',').filter(Boolean);
for (const p of periods) if (!demand.periods.some((d) => d.id === p)) throw new Error(`Unknown period ${p}`);

const proposalsPath = file(proposalsUrl(entry));
const proposals = existsSync(proposalsPath) ? parseProposals(readFileSync(proposalsPath, 'utf8')) : null;
if (!proposals) throw new Error(`No proposals file at ${proposalsPath}; nothing to precompute.`);

const engine = await loadEngine();
const inputs = { networkHash: await hashText(networkText), demandHash: await hashText(demandText), simulator: engine.fingerprint };

// One entry per distinct (scenario, period); proposals that share a scenario share a file.
interface Want { key: string; period: string; items: string; interventions: Intervention[]; proposals: { group: string; id: string }[] }
const wants = new Map<string, Want>();
for (const g of proposals.groups) for (const p of g.proposals) {
  const d = decodeScenario(network, linkHash(p.link));
  if (d.invalid || d.unplaced.length) { console.warn(`skip ${g.id}/${p.id}: its link no longer places on this network`); continue; }
  if (only && p.id !== only) continue;
  for (const period of periods) {
    const key = await resultKey(network, d.interventions, period);
    const w = wants.get(key) ?? { key, period, items: canonicalItems(network, d.interventions), interventions: d.interventions, proposals: [] };
    w.proposals.push({ group: g.id, id: p.id });
    wants.set(key, w);
  }
}
if (only && wants.size === 0) throw new Error(`No proposal with id ${only}`);

mkdirSync(outDir, { recursive: true });
const pathOf = (key: string) => join(outDir, `${key}.json`);
const readResult = (key: string): StoredResult | null => { const p = pathOf(key); return existsSync(p) ? parseResult(readFileSync(p, 'utf8')) : null; };
const current = (r: StoredResult | null) => !!r && r.inputs.networkHash === inputs.networkHash && r.inputs.demandHash === inputs.demandHash && r.inputs.simulator === inputs.simulator;

// Today's traffic by reason (baseline-intents.json, for the Assumptions tab): one baseline per period, with the proposals' own.
const baselinePath = join(outDir, 'baseline-intents.json');
const readBaselines = (): BaselineIntents | null => (existsSync(baselinePath) ? parseBaselineIntents(readFileSync(baselinePath, 'utf8')) : null);
const sameInputs = (b: BaselineIntents | null) => !!b && b.inputs.networkHash === inputs.networkHash && b.inputs.demandHash === inputs.demandHash && b.inputs.simulator === inputs.simulator;
const oldBaselines = readBaselines();
const haveBaseline = (p: string) => sameInputs(oldBaselines) && !!oldBaselines!.periods[p];

// Where today's through cars cut through (corridor, direction, reason): one traced run per period at the same seed, so its totals must equal the baseline's. Areas without `cutThroughCorridors` skip it.
const areaCfgPath = join(root, 'data/areas', `${area}.json`);
const areaCfg = existsSync(areaCfgPath) ? JSON.parse(readFileSync(areaCfgPath, 'utf8')) : {};
const corridorCfg = corridorCfgOf(areaCfg);
const corridorHash = corridorCfg ? (await hashText(JSON.stringify(corridorCfg))).slice(0, 16) : '';
const haveCorridors = (p: string) => sameInputs(oldBaselines) && !!oldBaselines!.periods[p]?.corridors?.flows.every((f) => f.links && f.enter && f.leave) && oldBaselines!.corridorDefs?.configHash === corridorHash;

// Baselines are shared: today's traffic does not depend on the scenario.
const todo = baselinesOnly ? [] : [...wants.values()].filter((w) => force || !current(readResult(w.key)));
const basePeriods = [...new Set([...todo.map((w) => w.period), ...(only ? [] : periods.filter((p) => force || !haveBaseline(p)))])];
const corridorPeriods = corridorCfg && !only ? periods.filter((p) => force || !haveCorridors(p)) : [];
// A traced run gives the same figures as an untraced one, so a period that needs both runs once, traced.
const jobs: Job[] = [
  ...corridorPeriods.map((period) => ({ key: null, period, interventions: [] as Intervention[], trace: true })),
  ...basePeriods.filter((p) => !corridorPeriods.includes(p)).map((period) => ({ key: null, period, interventions: [] as Intervention[] })),
  ...todo.map((w) => ({ key: w.key, period: w.period, interventions: w.interventions })),
];
console.log(`${wants.size} results wanted, ${wants.size - todo.length} already current, ${todo.length} to run (${jobs.length} simulations, ${jobsN} at a time)`);
if (jobs.length === 0) console.log('nothing to run');

const done = new Map<string, HourStats>(); // key or `base:<period>`
const traced = new Map<string, TracedHour>();
const t0 = Date.now();
await new Promise<void>((resolveAll, reject) => {
  let next = 0, live = Math.min(jobsN, Math.max(1, jobs.length)), finished = 0;
  for (let k = live; k > 0; k--) {
    const w = new Worker(new URL(import.meta.url), { workerData: { network: simNetwork, demand: demandText } as Payload, execArgv: process.execArgv });
    w.on('message', (m: { job: Job; stats?: HourStats; traced?: TracedHour; ms: number } | null) => {
      if (m) {
        if (m.traced) traced.set(m.job.period, m.traced);
        if (m.stats) done.set(m.job.key ?? `base:${m.job.period}`, m.stats);
        console.log(`  ${++finished}/${jobs.length} ${m.job.trace ? 'traced baseline' : m.job.key ?? 'baseline'} ${m.job.period} (${(m.ms / 1000).toFixed(0)} s)`);
      }
      w.postMessage(next < jobs.length ? jobs[next++] : null);
    });
    w.on('error', reject);
    w.on('exit', () => { if (--live === 0) resolveAll(); });
  }
});

const computed = new Date().toISOString();
// Where each reason's cars start and end, in approach groups (area config `approachGroups`), from the run's own per-trip tally.
const groups = areaCfg.approachGroups ? deriveApproachGroups(network.nodes, network.links, areaCfg.approachGroups as ApproachGroupsCfg) : null;
const nodeById = new Map(network.nodes.map((n) => [n.id, n]));
const endsOf = (s: HourStats) => {
  const by = s.metrics.cutThrough.byIntent;
  if (!groups || !by || !s.intentTrips) return undefined;
  const label = new Map(groups.groups.map((g) => [g.id, g.label]));
  return summarizeEnds(s.intentTrips, by.map((b) => b.id), (id) => groupOfNode(groups, nodeById as never, id), (g) => label.get(g) ?? g);
};
{
  const periodsOut: BaselineIntents['periods'] = sameInputs(oldBaselines) ? { ...oldBaselines!.periods } : {};
  for (const p of basePeriods) {
    const s = done.get(`base:${p}`);
    const e = s ? encodeBaselinePeriod(s.metrics, s.intentLinks, endsOf(s)) : null;
    if (e) periodsOut[p] = e; else console.warn(`baseline ${p} has no intents: the demand carries none, so no baseline-intents entry`);
  }
  let corridorDefs = sameInputs(oldBaselines) ? oldBaselines!.corridorDefs : undefined;
  if (corridorCfg && corridorPeriods.length) {
    const assignment = assignCorridors(network, corridorCfg);
    corridorDefs = { ...assignment.defs, configHash: corridorHash };
    for (const p of corridorPeriods) {
      const t = traced.get(p), at = periodsOut[p];
      if (!t || !at) { console.warn(`corridor table for ${p}: no traced run or no baseline entry, skipped`); continue; }
      const same = t.metrics.cutThrough.vehiclesPerHour === at.totalVph && at.byIntent.length === t.metrics.cutThrough.byIntent?.length
        && at.byIntent.every((b, i) => b.vehiclesPerHour === t.metrics.cutThrough.byIntent![i].vehiclesPerHour);
      if (!same) throw new Error(`The traced ${p} run does not reproduce the stored baseline's through cars by reason; the corridor table would not add up to it.`);
      if (t.check.unmatched || t.check.skippedEvents) throw new Error(`The traced ${p} run left ${t.check.unmatched} through cars without a route and dropped ${t.check.skippedEvents} route events.`);
      const r = corridorPeriod(network, assignment, corridorCfg, t.trips, at.byIntent.length, RUN_SECONDS / 3600);
      const total = r.period.flows.reduce((x, f) => x + f.vph, 0);
      if (r.noLocal || Math.abs(total - at.totalVph) > 1e-6) throw new Error(`The corridor table for ${p} holds ${total} cars an hour, not the baseline's ${at.totalVph} (${r.noLocal} cars used no side street).`);
      console.log(`corridor table ${p}: ${total} cars an hour in ${r.period.flows.length} flows (${t.check.ambiguousSteps} steps with ambiguous reasons)`);
      periodsOut[p] = { ...at, corridors: r.period };
    }
  }
  if ((basePeriods.length || corridorPeriods.length) && Object.keys(periodsOut).length) {
    const b: BaselineIntents = { version: BASELINE_INTENTS_VERSION, area, inputs, seed: RESULT_SEED, seconds: RUN_SECONDS, computed, periods: periodsOut, ...(corridorDefs ? { corridorDefs } : {}) };
    writeFileAtomic(baselinePath, JSON.stringify(b));
    console.log(`wrote baseline-intents.json: ${Object.keys(periodsOut).join(', ')}`);
  }
}
const sizes: { key: string; raw: number; gz: number }[] = [];
for (const w of todo) {
  const sc = done.get(w.key), base = done.get(`base:${w.period}`);
  if (!sc || !base) throw new Error(`Missing run for ${w.key}`);
  const r: StoredResult = {
    version: RESULT_VERSION, area, period: w.period, key: w.key, items: w.items, inputs, seed: RESULT_SEED, demandScale: 1, seconds: RUN_SECONDS, computed,
    scenario: encodeStats(sc), baseline: encodeStats(base),
  };
  const text = JSON.stringify(r);
  writeFileAtomic(pathOf(w.key), text);
  sizes.push({ key: w.key, raw: text.length, gz: gzipSync(text).length });
}

if (baselinesOnly) process.exit(0);
// A full run drops files for scenarios that are no longer published; a partial run leaves them.
if (!only && periods.length === demand.periods.length) {
  for (const f of readdirSync(outDir)) if (f.endsWith('.json') && f !== 'index.json' && f !== 'baseline-intents.json' && !wants.has(f.slice(0, -5))) { rmSync(join(outDir, f)); console.log(`removed ${f}`); }
}
const entries: StoredIndexEntry[] = [];
for (const f of readdirSync(outDir).sort()) {
  if (!f.endsWith('.json') || f === 'index.json' || f === 'baseline-intents.json') continue;
  const r = parseResult(readFileSync(join(outDir, f), 'utf8'));
  if (!r || !current(r)) continue;
  const w = wants.get(r.key);
  entries.push({ key: r.key, period: r.period, items: r.items, proposals: w?.proposals ?? [] });
}
const index: StoredIndex = { version: RESULT_VERSION, area, inputs, computed, results: entries };
writeFileAtomic(join(outDir, 'index.json'), JSON.stringify(index, null, 1) + '\n');

const total = readdirSync(outDir).filter((f) => f !== 'index.json' && f !== 'baseline-intents.json').reduce((t, f) => t + statSync(join(outDir, f)).size, 0);
console.log(`\nwrote ${sizes.length} files in ${((Date.now() - t0) / 1000).toFixed(0)} s; ${entries.length} in the index; directory ${(total / 1024).toFixed(0)} KB`);
if (sizes.length) console.log(`size per file: raw ${Math.max(...sizes.map((s) => s.raw)) >> 10} KB max, gzipped ${Math.max(...sizes.map((s) => s.gz)) >> 10} KB max, ${(sizes.reduce((t, s) => t + s.gz, 0) / sizes.length / 1024).toFixed(0)} KB mean`);
