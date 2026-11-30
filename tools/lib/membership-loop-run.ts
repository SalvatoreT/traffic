// The membership loop's file handling and control flow (calibration round 48); the CLI is tools/membership-loop.ts. Builds and simulator runs go through a `Runner`,
// so tests can stand in for them. Leak guards: the training file is pooled only from runs of the training demand and checked for withheld station ids; station
// choice and the stop rule read stations, the frozen split and simulated flows, never an assessment or a held-out score; the split file is hashed before and after.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { hashFile } from './run-manifest';
import { writeFileAtomic } from './atomic';
import { heldStationIds, withheldStationIds, type SplitManifest } from './lineage';
import { diagnose, fitFinalsFromReport, renderDiagnostics, type PassDiag, type StationInfo, type WatchFile } from './loop-diagnostics';
import type { SelectOd } from './through-membership';
import { STOP_RATIO, assertNoWithheld, blockSwitches, CEILING_ABORT_SHARE, endAlongLinesFromReport, endAlongSwitch, endSeedLinesFromReport, seedPairsSwitch, CEILING_LOW_SHARE, checkFitReport, offeredShare, gatePriorFromReport, checkRunSet, pooledShift, passSeeds, iterationStats, membershipFile, poolBlocks, poolStations, routeWeightLinesFromReport, routeWeightSwitch, selectStations, shareLinesFromReport, stopDecision, throughLinesFromReport, type BlockSwitches, type CeilingStat, type EndAlongLine, type IterationStats, type Pooled, type RouteWeightLine, type RunSet, type Selection, type ShareLine, type Shift, type StationRec, type ThroughLine } from './membership-loop';
import type { MembershipEvidence } from './through-membership';

export type View = 'shipped' | 'training';
export interface LoopOptions { root: string; area: string; views: View[]; periods: string[]; seeds: number[]; iterations: number; jobs: number; dir: string; configPath: string; resume: boolean; /** Stations to follow pass by pass (report only). */ watch?: WatchFile }
export interface CalibrateJob { period: string; seed: number; demand: string; out: string }
export interface Runner {
  build(view: View, logFile: string): void | Promise<void>;
  calibrate(jobs: CalibrateJob[], concurrency: number, logDir: string): Promise<void>;
}
export interface LoopPaths { config: string; demand: Record<View, string>; report: Record<View, string>; stations: string; membership: Record<View, string>; membershipConfig: Record<View, string>; split: string; network: string; /** Round 51 sub-switches of the simulatedMembership entry. */ blocks: BlockSwitches; /** Round 52 sub-switch routeWeightPerBlock. */ routeWeight?: boolean; /** Round 53 sub-switch endAlong. */ endAlong?: boolean; /** Round 53 D8 countFit.endAlong.seedPairs. */ seedPairs?: boolean }

/** File locations from the demand config; the membership files are the ones `countFit.throughTargets.simulatedMembership` names. */
export function loopPaths(root: string, configPath: string, cfg: any): LoopPaths {
  const fc = cfg.countFit, sm = fc?.throughTargets?.simulatedMembership;
  if (!sm) throw new Error('the config has no countFit.throughTargets.simulatedMembership entry; apply the round 48 candidate first (openspec/changes/archive/2026-11-19-calibration-round-48/apply-candidate.py)');
  const abs = (p: string) => resolve(root, p);
  return {
    config: abs(configPath), demand: { shipped: abs(cfg.output), training: abs(fc.validation.demandOutput) },
    report: { shipped: abs(fc.output), training: abs(fc.output.replace(/\.md$/, '.cv.md')) },
    stations: abs(fc.stationsOutput), membership: { shipped: abs(sm.file), training: abs(sm.trainingFile) }, membershipConfig: { shipped: sm.file, training: sm.trainingFile },
    split: abs(fc.validation.splitFile ?? `data/demand/${cfg.area}.split.json`), network: abs(cfg.network), blocks: blockSwitches(sm), ...(routeWeightSwitch(sm) ? { routeWeight: true } : {}), ...(endAlongSwitch(sm) ? { endAlong: true } : {}), ...(seedPairsSwitch(fc.endAlong) ? { seedPairs: true } : {}),
  };
}

const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;
const sodFiles = (dir: string, period: string) => readdirSync(dir).filter((f) => f.startsWith(`sod-${period}-`) && f.endsWith('.json')).sort((a, b) => Number(a.match(/-(\d+)\.json$/)![1]) - Number(b.match(/-(\d+)\.json$/)![1]));

export interface PassReport { pass: number; view: View; period: string; /** Car veh/h the pass's demand offers; the loop reports it because a fit on simulated membership can move volume. */ offered: number; selected: number; withHits: number; zeroHit: string[]; absent: string[]; /** Round 51: select-link blocks without a counted trip in the pool (they keep static routes in the fit), for the through targets and for the shares; absent when the sub-switch is off. */ zeroHitThrough?: string[]; zeroHitBlocks?: string[]; shift: Shift | null; /** Gate prior ceilings of the build this pass ran on (round 49): stations, how many ended above their ceiling and the excess in veh/h; absent when the switch is off. */ ceiling?: CeilingStat }
export interface LoopSummary { passes: number; stoppedEarly: boolean; /** The stop rule at the end of the run: met at a pass, or not met by the cap with the lines that blocked it. */ stop: { met: boolean; pass: number | null; cap: number; blocking: string[] }; /** Report-only per-pass diagnostics (round 55). */ diagnostics: PassDiag[]; reports: PassReport[]; hashes: Record<string, string>; stayStatic: Record<string, Selection['stayStatic']>; selected: Record<string, number>; withheld: Record<string, number>; /** Gate prior ceilings per build, keyed `view:pass` (the final build has the pass number `passes`); absent when the switch is off. */ ceilings?: Record<string, Record<string, CeilingStat>>; /** Round 51: each build's share and through lines from the fit report, keyed `view:pass`. */ targets?: Record<string, { shares: ShareLine[]; through: ThroughLine[]; routes?: RouteWeightLine[]; endAlong?: EndAlongLine[] }> }

/** The stations file's entries and the split's withheld ids, read when needed (the stations file is rewritten by the shipped build). */
function selections(p: LoopPaths, periods: string[]): Record<View, Selection[]> {
  const st = readJson<{ stations: StationRec[] }>(p.stations).stations;
  const withheld = withheldStationIds(readJson<SplitManifest>(p.split));
  return { shipped: periods.map((q) => selectStations(st, q)), training: periods.map((q) => selectStations(st, q, withheld)) };
}

export async function runLoop(o: LoopOptions, r: Runner, log: (s: string) => void = console.log): Promise<LoopSummary> {
  const cfg = readJson<any>(resolve(o.root, o.configPath));
  const p = loopPaths(o.root, o.configPath, cfg);
  if (o.seeds.length < 2) throw new Error('at least two seeds are needed for a standard error');
  if (!o.resume) {
    const stale = [...(existsSync(o.dir) && readdirSync(o.dir).length ? [o.dir] : []), ...o.views.map((v) => p.membership[v]).filter((f) => existsSync(f))];
    if (stale.length) throw new Error(`leftover loop files from an earlier run: ${stale.join(', ')}; move them away or pass --resume`);
  }
  mkdirSync(o.dir, { recursive: true });
  const statePath = join(o.dir, 'state.json');
  const state: { done: string[]; stoppedAfter: number | null; reports: PassReport[]; stationsSha: string | null; diagnostics?: PassDiag[]; lastBlocking?: string[]; ceilings?: Record<string, Record<string, CeilingStat>>; targets?: Record<string, { shares: ShareLine[]; through: ThroughLine[]; routes?: RouteWeightLine[]; endAlong?: EndAlongLine[] }> } = o.resume && existsSync(statePath) ? readJson(statePath) : { done: [], stoppedAfter: null, reports: [], stationsSha: null };
  const save = () => writeFileAtomic(statePath, JSON.stringify(state, null, 1));
  const configSha = hashFile(p.config), splitSha = hashFile(p.split);
  const once = async (id: string, f: () => void | Promise<void>) => { if (state.done.includes(id)) { log(`skip ${id} (done)`); return; } log(`start ${id}`); await f(); state.done.push(id); save(); };
  const bin = (view: View, k: number) => join(o.dir, `iter${k}`, view);
  const verify = (view: View, k: number, fileKey: 'first' | 'pooled', final = false) => {
    const text = readFileSync(p.report[view], 'utf8');
    const used = fileKey === 'pooled';
    const file = used ? readJson<{ periods: Record<string, { stations: { hits: object } }> }>(p.membership[view]) : null;
    const runs = Object.fromEntries(o.periods.map((q) => [q, o.seeds.length * k]));
    const minStations = Object.fromEntries(o.periods.map((q) => [q, file ? Object.keys(file.periods[q]?.stations.hits ?? {}).length : 0]));
    const withBlocks = used && p.blocks.shares ? Object.fromEntries(o.periods.map((q) => { const b = (file as { periods: Record<string, { blocks?: { runs: number; hits: object } }> }).periods[q]?.blocks; return [q, { runs: b?.runs ?? -1, blocks: Object.keys(b?.hits ?? {}).length }]; })) : undefined;
    const res = checkFitReport(text, { view, file: used ? p.membershipConfig[view] : null, runs: used ? runs : {}, minStations, blocks: withBlocks });
    if (res.problems.length) throw new Error(`${view} view, pass ${k}: ${res.problems.join('; ')}`);
    for (const [q, v] of Object.entries(res.periods)) if (v.stations !== minStations[q]) throw new Error(`${view} view, ${q}: ${v.stations} stations took simulated membership but the file holds ${minStations[q]}`);
    const ceil = gatePriorFromReport(text);
    if (Object.keys(ceil).length) { (state.ceilings ??= {})[`${view}:${k}`] = ceil; log(`pass ${k} ${view} build: gate prior ceilings ${o.periods.map((q) => (ceil[q] ? `${q} ${ceil[q].stations} stations, ${ceil[q].above} above ceiling, excess ${ceil[q].excess} veh/h` : `${q} none`)).join('; ')}`); }
    for (const [q, c] of Object.entries(ceil)) {
      log(`pass ${k} ${view} ${q}: offered car demand is ${(100 * offeredShare(c)).toFixed(1)}% of the static fit's (${c.finalTotal} of ${c.staticTotal} veh/h)`);
      if (c.gate && c.nonGate) log(`pass ${k} ${view} ${q}: ceiling stations gate ${c.gate.stations} (${c.gate.above} above, excess ${c.gate.excess}, removed by projection ${c.gate.removed}), non-gate ${c.nonGate.stations} (${c.nonGate.above} above, excess ${c.nonGate.excess}, removed by projection ${c.nonGate.removed})`);
      if (c.byType) log(`pass ${k} ${view} ${q}: offered car by flow type, static then final: ${['through', 'local', 'ramp'].map((t) => `${t} ${c.byType!.static[t] ?? 0} to ${c.byType!.final[t] ?? 0}`).join(', ')}`);
      if (c.ends) log(`pass ${k} ${view} ${q}: non-gate trip ends, static then final: origins inside the study area ${c.ends.originInside.join(' to ')}, outside ${c.ends.originOutside.join(' to ')}; destinations inside ${c.ends.destInside.join(' to ')}, outside ${c.ends.destOutside.join(' to ')}`);
      if (final && c.finalTotal < c.staticTotal * (1 - CEILING_LOW_SHARE)) log(`WARNING ${view} view, ${q}, final build: offered car demand is ${(100 * (1 - offeredShare(c))).toFixed(1)}% below the static fit's (limit ${100 * CEILING_LOW_SHARE}%, ASSUMPTION): the fit may be trading volume for fit. Reported figure, not a stop (lead decision of 2026-11-19, kept in round 52): carry on to the screen and report it`);
    }
    const shareLines = shareLinesFromReport(text).filter((x) => o.periods.includes(x.period)), throughLines = throughLinesFromReport(text).filter((x) => o.periods.includes(x.period));
    const routeLines = routeWeightLinesFromReport(text).filter((x) => o.periods.includes(x.period));
    if (p.routeWeight && used && view === 'shipped') {
      if (!routeLines.length) throw new Error(`${view} view, pass ${k}: the fit report has no "Route weight" line although routeWeightPerBlock is on: the build did not apply the sub-switch`);
      for (const q of o.periods) if (!routeLines.some((x) => x.period === q && x.membership === 'simulated')) log(`WARNING pass ${k} ${view} ${q}: no whole-street route station took simulated membership, so none was weighted by its blocks (static routes)`);
    }
    const endLines = endAlongLinesFromReport(text).filter((x) => o.periods.includes(x.period));
    if (p.endAlong && used && view === 'shipped') {
      for (const q of o.periods) if (!endLines.some((x) => x.period === q)) throw new Error(`${view} view, pass ${k}: the fit report has no "End along" line for ${q} although endAlong is on: the build did not apply the sub-switch`);
      for (const x of endLines) if (x.membership !== 'simulated') log(`WARNING pass ${k} ${view} ${x.period}: the end-along target of ${x.label} took static routes (no simulated trip on the run)`);
    }
    const seedLines = endSeedLinesFromReport(text).filter((x) => o.periods.includes(x.period));
    if (p.seedPairs && used && view === 'shipped') for (const q of o.periods) if (!seedLines.some((x) => x.period === q)) throw new Error(`${view} view, pass ${k}: the fit report has no "End along seed" line for ${q} although seedPairs is on: the build did not seed`);
    for (const x of seedLines) log(`pass ${k} ${view} ${x.period}: end along seed ${x.label}: target ${x.target} veh/h, seed before ${x.before}, added ${x.added} (capped ${x.capped}), after ${x.after}, ${x.pairs} pairs from ${x.origins} origins`);
    if (shareLines.length || throughLines.length || routeLines.length || endLines.length) (state.targets ??= {})[`${view}:${k}`] = { shares: shareLines, through: throughLines, ...(routeLines.length ? { routes: routeLines } : {}), ...(endLines.length ? { endAlong: endLines } : {}) };
    for (const x of endLines) log(`pass ${k} ${view} ${x.period}: end along ${x.label} (${x.membership}): target ${x.target} veh/h, weight ${x.weight}, fit ${x.final} on the membership used (${x.staticFinal} on static routes), after the count-only fit ${x.afterFit} (${x.staticAfterFit}), offered ${x.offered} (${x.staticOffered}), ${x.flows} flows, ${x.nodes.length} nodes`);
    for (const x of routeLines) log(`pass ${k} ${view} ${x.period}: route weight ${x.id} (${x.membership}): base ${x.base}, ${x.blocks} blocks, weight ${x.weight}`);
    for (const x of shareLines) log(`pass ${k} ${view} ${x.period}: share ${x.label} (${x.membership}): target ${x.target}%, fit ${x.final}% on simulated membership, ${x.staticFinal}% on static routes, offered ${x.offered}% (static routes ${x.staticOffered}%), ${x.flows} flows`);
    for (const x of throughLines) log(`pass ${k} ${view} ${x.period}: through target ${x.label} (${x.membership}): target ${x.target} veh/h, fit ${x.final} on the membership used, ${x.staticFinal} on static routes, offered ${x.offered} (static routes ${x.staticOffered})`);
    if (k >= 1) for (const [q, c] of Object.entries(ceil)) {
      if (c.finalTotal > c.staticTotal * (1 + CEILING_ABORT_SHARE)) throw new Error(`${view} view, ${q}, pass ${k}: offered car demand ${c.finalTotal} veh/h is ${(100 * (c.finalTotal / c.staticTotal - 1)).toFixed(1)}% above the static fit's ${c.staticTotal} (limit ${100 * CEILING_ABORT_SHARE}%, ASSUMPTION): the growth moved to non-gate origins. Stopping before this pass's seed runs; send the loop log, the build log and the fit report to the lead`);
    }
    return res;
  };
  const runBuild = (id: string, view: View) => r.build(view, join(o.dir, 'logs', `${id}.log`));
  const checkBuild = (id: string, view: View, k: number, final: boolean) => {
    if (hashFile(p.config) !== configSha) throw new Error('the demand config changed during the loop; membership evidence is tied to its hash');
    const s = hashFile(p.stations);
    if (state.stationsSha && s !== state.stationsSha) throw new Error('the stations file changed between builds; membership evidence is tied to its hash');
    if (view === 'shipped') state.stationsSha = s;
    verify(view, k, k === 0 && !final ? 'first' : 'pooled', final);
    const rp = p.report[view], stem = basename(rp, '.md'), dst = join(o.dir, 'fits', id);
    mkdirSync(dst, { recursive: true });
    for (const f of readdirSync(dirname(rp))) if (f === basename(rp) || (f.startsWith(`${stem}.stations-`) && f.endsWith('.md'))) copyFileSync(join(dirname(rp), f), join(dst, f));
  };
  const build = (id: string, view: View, k: number, final: boolean) => once(id, async () => { await runBuild(id, view); checkBuild(id, view, k, final); });
  // From pass 1 on the stations file the shipped build writes is the one pass 0 wrote (checkBuild stops the loop otherwise), so the views build side by side; the checks run in view order.
  const buildViews = async (k: number) => {
    const ids = o.views.map((v) => `i${k}-${v}-build`);
    if (k < 1 || o.views.length < 2 || ids.some((id) => state.done.includes(id))) return;
    for (const id of ids) log(`start ${id}`);
    await Promise.all(o.views.map((v, i) => runBuild(ids[i], v)));
    for (const [i, v] of o.views.entries()) { checkBuild(ids[i], v, k, false); state.done.push(ids[i]); save(); }
  };

  for (let k = 0; k < o.iterations; k++) {
    await buildViews(k);
    for (const v of o.views) {
      if (k < 1 || o.views.length < 2 || !state.done.includes(`i${k}-${v}-build`)) await build(`i${k}-${v}-build`, v, k, false);
      mkdirSync(bin(v, k), { recursive: true });
      if (!existsSync(join(bin(v, k), 'demand.json'))) copyFileSync(p.demand[v], join(bin(v, k), 'demand.json'));
      await once(`i${k}-${v}-runs`, async () => {
        const jobs: CalibrateJob[] = o.periods.flatMap((q) => passSeeds(o.seeds, k).map((s) => ({ period: q, seed: s, demand: join(bin(v, k), 'demand.json'), out: join(bin(v, k), `sod-${q}-${s}.json`) })));
        await r.calibrate(jobs, o.jobs, join(o.dir, 'logs', `i${k}-${v}`));
      });
    }
    await once(`i${k}-pool`, () => {
      const sel = selections(p, o.periods);
      const evidence: Partial<Record<View, MembershipEvidence>> = {};
      const inStudy = new Set(p.blocks.throughTargets ? readJson<{ nodes: { id: number; inStudyArea?: boolean }[] }>(p.network).nodes.filter((n) => n.inStudyArea).map((n) => n.id) : []);
      const reports: PassReport[] = [];
      const stats: Record<string, IterationStats[]> = {};
      for (const v of o.views) {
        const pooled: Record<string, Pooled> = {}, setups: Record<string, string> = {};
        for (const [qi, q] of o.periods.entries()) {
          const sets: RunSet[] = [];
          let lastSod: SelectOd[] = [];
          stats[`${v}:${q}`] = [];
          for (let j = 0; j <= k; j++) {
            const dir = bin(v, j), demandPath = join(dir, 'demand.json');
            const files = sodFiles(dir, q);
            const sod = files.map((f) => readJson<SelectOd>(join(dir, f)));
            const ev = checkRunSet(sod, files, { demandHash: hashFile(demandPath)!, period: q, area: o.area, view: v, seeds: passSeeds(o.seeds, j), seen: new Set() });
            if (evidence[v] && JSON.stringify(evidence[v]) !== JSON.stringify(ev.evidence)) throw new Error(`${v} view: iteration ${j} ran on different evidence (simulator, config, stations, split) from the others`);
            evidence[v] = ev.evidence;
            if (ev.evidence.config !== configSha || ev.evidence.stations !== hashFile(p.stations) || ev.evidence.network !== hashFile(p.network)) throw new Error(`${v} view, iteration ${j}: the runs do not match the config, stations or network on disk`);
            setups[q] = ev.setup;
            const demand = readJson<{ periods: { id: string; flows: { origin: number; destination: number; vehPerHour: number; mode?: string }[] }[] }>(demandPath);
            lastSod = sod;
            sets.push({ label: `${dir} (${files.length} seeds)`, flows: demand.periods.find((x) => x.id === q)!.flows.filter((f) => !f.mode), sod });
            stats[`${v}:${q}`].push(iterationStats(sod, new Set(sel[v][qi].selected.map((s) => s.id))));
          }
          const s = sel[v][qi];
          try {
            const recency = cfg.countFit?.recency?.enabled ? { referenceYear: cfg.countFit.recency.referenceYear as number, recentYears: cfg.countFit.recency.recentYears as number } : null;
            const rp = p.report[v], fitText = join(o.dir, 'fits', `i${k}-${v}-build`, `${basename(rp, '.md')}.stations-${q}.md`);
            const d = diagnose({ pass: k, view: v, period: q, runs: lastSod, stations: readJson<{ stations: StationInfo[] }>(p.stations).stations, held: heldStationIds(readJson<SplitManifest>(p.split)), recency, watch: o.watch ?? null, fit: existsSync(fitText) ? fitFinalsFromReport(readFileSync(fitText, 'utf8')) : null });
            (state.diagnostics ??= []).push(d);
            if (d.geh) log(`pass ${k} ${v} ${q}: recent judged stations within GEH 5 on this pass's seeds: ${d.geh.ok} of ${d.geh.n} (${v === 'training' ? 'held out' : 'fitted'}; ${d.geh.unmeasured} not measured)`);
            for (const w of d.watch.filter((x) => x.group === 'held-out miss')) log(`pass ${k} ${v} ${q}: watched ${w.label}: counted ${Math.round(w.counted)}, shipped fit ${w.fit === null ? '-' : Math.round(w.fit)}, simulated ${w.sim === null ? '-' : Math.round(w.sim)}`);
            const dg = d.watch.filter((x) => x.group === 'diagonal');
            if (dg.length) log(`pass ${k} ${v} ${q}: diagonal stations, counted ${Math.round(dg.reduce((a, w) => a + w.counted, 0))}, simulated ${dg.every((w) => w.sim !== null) ? Math.round(dg.reduce((a, w) => a + w.sim!, 0)) : '-'}`);
          } catch (e) { log(`WARNING pass ${k} ${v} ${q}: diagnostics failed (${(e as Error).message}); the loop carries on, they are report only`); }
          pooled[q] = poolStations(sets, new Set(s.selected.map((x) => x.id)));
          if (p.blocks.throughTargets) pooled[q].through = poolBlocks(sets, inStudy);
          if (p.blocks.shares) pooled[q].blocks = poolBlocks(sets, new Set());
          const last = stats[`${v}:${q}`];
          reports.push({ pass: k, view: v, period: q, ...(pooled[q].through ? { zeroHitThrough: pooled[q].through!.zeroHit } : {}), ...(pooled[q].blocks ? { zeroHitBlocks: pooled[q].blocks!.zeroHit } : {}), offered: Math.round(sets[sets.length - 1].flows.reduce((a, f) => a + f.vehPerHour, 0)), selected: s.selected.length, withHits: Object.keys(pooled[q].measured.hits).length, zeroHit: pooled[q].zeroHit, absent: pooled[q].absent, shift: last.length > 1 ? pooledShift(last) : null, ...(state.ceilings?.[`${v}:${k}`]?.[q] ? { ceiling: state.ceilings[`${v}:${k}`][q] } : {}) });
        }
        const file = membershipFile({ area: o.area, networkId: readJson<{ id: string }>(p.network).id, evidence: evidence[v]!, setups, periods: pooled, iterations: k + 1, view: v });
        if (v === 'training') assertNoWithheld(file as never, withheldStationIds(readJson<SplitManifest>(p.split)));
        mkdirSync(dirname(p.membership[v]), { recursive: true });
        writeFileAtomic(p.membership[v], JSON.stringify(file));
        mkdirSync(join(o.dir, 'pools'), { recursive: true });
        copyFileSync(p.membership[v], join(o.dir, 'pools', `i${k}-${v}.json`));
      }
      state.reports.push(...reports);
      for (const x of reports) log(`pass ${k} ${x.view} ${x.period}: ${x.offered} car veh/h offered; ${x.withHits} of ${x.selected} selected stations have pairs; zero hits: ${x.zeroHit.length ? x.zeroHit.join(', ') : 'none'}; not exported: ${x.absent.length ? x.absent.join(', ') : 'none'}${x.zeroHitBlocks ? `; share blocks without a simulated trip (static routes): ${x.zeroHitBlocks.length ? x.zeroHitBlocks.join(', ') : 'none'}` : ''}${x.zeroHitThrough ? `; through blocks without a counted through trip (static routes): ${x.zeroHitThrough.length ? x.zeroHitThrough.join(', ') : 'none'}` : ''}${x.ceiling ? `; ceiling stations ${x.ceiling.stations}, above ceiling ${x.ceiling.above}, excess ${x.ceiling.excess} veh/h` : ''}${x.shift ? `; flow change ${x.shift.flowRatio.toFixed(2)} and membership change ${x.shift.membershipRatio.toFixed(2)} of the seed standard error over ${x.shift.stations} stations` : ''}`);
      const dec = stopDecision(k, reports);
      state.lastBlocking = dec.blocking;
      if (dec.met) state.stoppedAfter = k;
      else if (k >= 1) log(`pass ${k}: stop rule not met (limit ${STOP_RATIO} on the pooled flow and membership change over its seed standard error): ${dec.blocking.join('; ')}`);
      writeFileAtomic(join(o.dir, 'diagnostics.md'), renderDiagnostics(state.diagnostics ?? [], { reports: state.reports }));
    });
    if (state.stoppedAfter !== null && state.stoppedAfter <= k) { log(`stop rule met at pass ${state.stoppedAfter}`); break; }
  }
  const passes = state.stoppedAfter !== null ? state.stoppedAfter + 1 : o.iterations;
  const hashes: Record<string, string> = {};
  for (const v of o.views) {
    await build(`final-${v}-build`, v, passes, true);
    hashes[`${v} demand`] = hashFile(p.demand[v])!.slice(0, 16);
    hashes[`${v} membership file`] = hashFile(p.membership[v])!.slice(0, 16);
  }
  if (hashFile(p.split) !== splitSha) throw new Error('the frozen split file changed during the loop');
  const stay: LoopSummary['stayStatic'] = {}, selected: LoopSummary['selected'] = {}, withheldN: LoopSummary['withheld'] = {};
  const sel = selections(p, o.periods);
  for (const v of o.views) for (const s of sel[v]) { stay[`${v}:${s.period}`] = s.stayStatic; selected[`${v}:${s.period}`] = s.selected.length; withheldN[`${v}:${s.period}`] = s.withheld.length; }
  const stop = { met: state.stoppedAfter !== null, pass: state.stoppedAfter, cap: o.iterations, blocking: state.stoppedAfter !== null ? [] : state.lastBlocking ?? [] };
  if (!stop.met) log(`stop rule not met by the cap of ${o.iterations} passes: ${stop.blocking.join('; ') || 'no comparison'}`);
  return { passes, stoppedEarly: state.stoppedAfter !== null && state.stoppedAfter + 1 < o.iterations, stop, diagnostics: state.diagnostics ?? [], reports: state.reports, hashes, stayStatic: stay, selected, withheld: withheldN, ...(state.ceilings ? { ceilings: state.ceilings } : {}), ...(state.targets ? { targets: state.targets } : {}) };
}

/** The loop's report as Markdown. */
export function renderReport(s: LoopSummary, o: { seeds: number[]; periods: string[] }): string {
  const L = ['# Membership loop (calibration rounds 48 to 55)', '', `Seeds ${o.seeds[0]} to ${o.seeds[o.seeds.length - 1]} on pass 0, shifted by their span on each later pass, periods ${o.periods.join(', ')}. Passes run: ${s.passes} of at most ${s.stop.cap}${s.stop.met ? ` (stop rule met at pass ${s.stop.pass})` : ` (stop rule not met: ${s.stop.blocking.join('; ') || 'no comparison'})`}. Pooled with equal weight over passes (successive averages, step 1/n, ASSUMPTION for this fixed point).`, '',
    '| Pass | View | Period | Offered car veh/h | Selected | With pairs | Zero hits | Not exported | Flow change / seed SE | Membership change / seed SE | Ceiling stations | Above ceiling | Excess veh/h | Offered / static fit |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...s.reports.map((x) => `| ${x.pass} | ${x.view} | ${x.period} | ${x.offered} | ${x.selected} | ${x.withHits} | ${x.zeroHit.join(', ') || '-'} | ${x.absent.join(', ') || '-'} | ${x.shift ? x.shift.flowRatio.toFixed(2) : '-'} | ${x.shift ? x.shift.membershipRatio.toFixed(2) : '-'} | ${x.ceiling ? x.ceiling.stations : '-'} | ${x.ceiling ? x.ceiling.above : '-'} | ${x.ceiling ? x.ceiling.excess : '-'} | ${x.ceiling ? `${(100 * offeredShare(x.ceiling)).toFixed(1)}%` : '-'} |`),
    '', '## Static membership', '', ...Object.entries(s.stayStatic).map(([k, v]) => `- ${k}: ${v.length ? v.map((x) => `${x.id} (${x.reason})`).join('; ') : 'none'}`), '', ...(s.ceilings ? ['## Gate prior ceilings, by build', '', ...Object.entries(s.ceilings).flatMap(([k, v]) => Object.entries(v).map(([q, c]) => `- ${k} ${q}: ${c.stations} stations, ${c.above} above ceiling, excess ${c.excess} veh/h; offered ${(100 * offeredShare(c)).toFixed(1)}% of the static fit${c.gate && c.nonGate ? `; gate ${c.gate.stations} (${c.gate.above} above, removed ${c.gate.removed}), non-gate ${c.nonGate.stations} (${c.nonGate.above} above, removed ${c.nonGate.removed})` : ''}${c.ends ? `; non-gate ends origins inside ${c.ends.originInside.join(' to ')}, outside ${c.ends.originOutside.join(' to ')}, destinations inside ${c.ends.destInside.join(' to ')}, outside ${c.ends.destOutside.join(' to ')}` : ''}`)), ''] : []), ...(s.targets ? ['## Share and through targets, by build', '', 'Each target against the fit\'s own figure on the membership it used and on the static routes (calibration round 51). Shares in percent, through figures in cars per hour.', '', ...Object.entries(s.targets).flatMap(([k, v]) => [...v.shares.map((x) => `- ${k} ${x.period} share ${x.label} (${x.membership}): target ${x.target}%, fit ${x.final}% (static routes ${x.staticFinal}%), offered ${x.offered}% (static routes ${x.staticOffered}%), ${x.flows} flows`), ...v.through.map((x) => `- ${k} ${x.period} through ${x.label} (${x.membership}): target ${x.target}, fit ${x.final} (static routes ${x.staticFinal}), offered ${x.offered} (static routes ${x.staticOffered})`), ...(v.routes ?? []).map((x) => `- ${k} ${x.period} route weight ${x.id} (${x.membership}): base ${x.base}, ${x.blocks} blocks, weight ${x.weight}`), ...(v.endAlong ?? []).map((x) => `- ${k} ${x.period} end along ${x.label} (${x.membership}): target ${x.target}, weight ${x.weight}, fit ${x.final} (static routes ${x.staticFinal}), after fit ${x.afterFit} (static routes ${x.staticAfterFit}), offered ${x.offered} (static routes ${x.staticOffered}), ${x.flows} flows, nodes ${x.nodes.join(' ')}`)]), ''] : []), '## Files', '', ...Object.entries(s.hashes).map(([k, v]) => `- ${k}: ${v}`), '', ...(s.diagnostics.length ? [renderDiagnostics(s.diagnostics, { reports: s.reports }), ''] : [])];
  return L.join('\n');
}
