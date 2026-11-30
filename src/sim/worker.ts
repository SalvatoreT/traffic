/// <reference lib="webworker" />
import * as pkg from './pkg/traffic_sim.js';
import { MockSimulation } from './mock';
import type { FromWorker, SimCtor, SimLike, SimStats, ToWorker } from './protocol';
import type { Intervention, Metrics } from '../types';
import { clampStep, isFinishedAt } from '../lib/run';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
const post = (m: FromWorker, tr: Transferable[] = []) => ctx.postMessage(m, tr);

const STEP = 0.25;
let Ctor: SimCtor | null = null;
let network = '', demand = '';
let cfg = { seed: 1, period: '', demandScale: 1 };
let interventions: Intervention[] = [];
let scenario: SimLike | null = null;
/** The scenario has interventions, so a baseline runs beside it (otherwise the scenario is the baseline). */
let comparing = false;
/** Whole seconds of the baseline whose stats are kept: about 70 KB each on the study area. */
const SNAPSHOT_MAX_S = 600;
/** The baseline of one period, demand scale and seed, kept across restarts: it is stepped only past where it has been, and its stats are
 * kept for each whole second up to `SNAPSHOT_MAX_S`, so a restart replays them instead of rebuilding and stepping it again. */
interface Baseline { key: string; sim: SimLike; snaps: Map<number, SimStats> }
let baseline: Baseline | null = null;
const baselineKey = () => `${cfg.period}|${cfg.demandScale}|${cfg.seed}`;
/** A stats message waits for a time the baseline has stats for. */
let statsDue = false;
let speed = 1;
let running = false;
let pending = 0;
let lastTick = 0;
let lastStats = 0;
let epoch = 0;
let winStart = 0;
let winSim = 0;
const resetWindow = () => { winStart = performance.now(); winSim = 0; };
let timer: ReturnType<typeof setTimeout> | null = null;

/** Both runs start loaded: the engine places today's traffic and settles it before time zero. The scenario's interventions go in with the
 * config so the placement already respects them; the baseline takes none. */
const make = (ivs: Intervention[]): SimLike => new Ctor!(network, demand, JSON.stringify({ ...cfg, interventions: ivs }));
const dispose = (s: SimLike | null) => { try { s?.free?.(); } catch { /* ignore */ } };

/** Building a run steps a settle interval before time zero, which takes seconds: tell the page so it can show its cover. */
function whileBuilding(work: () => void) {
  post({ t: 'busy', busy: true });
  try { work(); } finally { post({ t: 'busy', busy: false }); }
}

function capture(b: Baseline) {
  const t = b.sim.time();
  if (t <= SNAPSHOT_MAX_S && Number.isInteger(t) && !b.snaps.has(t)) b.snaps.set(t, statsOf(b.sim));
}
/** Step the baseline to the scenario's time, stopping at each whole second while its stats are kept. */
function followScenario() {
  if (!comparing || !baseline || !scenario) return;
  const b = baseline;
  const t = scenario.time();
  while (b.sim.time() < t) {
    const now = b.sim.time();
    b.sim.step((now < SNAPSHOT_MAX_S ? Math.min(t, Math.floor(now) + 1) : t) - now);
    capture(b);
  }
}
/** The baseline for a run from t=0. One that has gone past the kept seconds is rebuilt; the kept stats stay valid. */
function ensureBaseline() {
  const key = baselineKey();
  if (baseline && baseline.key !== key) { dispose(baseline.sim); baseline = null; }
  if (!baseline) baseline = { key, sim: make([]), snaps: new Map() };
  else if (baseline.sim.time() > SNAPSHOT_MAX_S) { dispose(baseline.sim); baseline.sim = make([]); }
  capture(baseline);
}
/** Baseline stats at the scenario's time `t`: kept, or live when the baseline is there; null while it is ahead and has none for `t`. */
function baselineAt(t: number): { stats: SimStats; live: boolean } | null {
  const b = baseline!;
  const kept = b.snaps.get(t);
  if (kept) return { stats: kept, live: false };
  return b.sim.time() === t ? { stats: statsOf(b.sim), live: true } : null;
}
/** While the baseline is ahead its stats exist at whole seconds only, so a step taken while stats are wanted stops at the next one. */
function alignStep(secs: number, wanted: boolean): number {
  if (!wanted || !comparing || !baseline || !scenario) return secs;
  const t = scenario.time();
  return baseline.sim.time() > t && !Number.isInteger(t) ? Math.min(secs, Math.ceil(t) - t) : secs;
}

function rebuild() {
  dispose(scenario); scenario = null;
  if (baseline && baseline.key !== baselineKey()) { dispose(baseline.sim); baseline = null; }
  scenario = make(interventions);
  comparing = interventions.length > 0;
  if (comparing) ensureBaseline();
}
/** Restart both runs from t=0 so elapsed time stays identical for the comparison. */
function restart() {
  if (!scenario) { whileBuilding(() => { rebuild(); pending = 0; resetWindow(); postFrame(); postStats(); }); return; }
  whileBuilding(() => {
    // The scenario is set first: `reset` rebuilds the initial state with it in force. A scenario the engine refuses (a signal cycle
    // too short for its phases) leaves no run, so no result is shown as if it had run; the error message says why.
    try { scenario!.setInterventions(JSON.stringify(interventions)); } catch (e) {
      dispose(scenario); scenario = null; comparing = false; running = false;
      throw e;
    }
    scenario!.reset();
    comparing = interventions.length > 0;
    if (comparing) ensureBaseline();
    pending = 0; resetWindow();
    postFrame(); postStats();
  });
}

function parseMetrics(s: SimLike): Metrics | null {
  try { return JSON.parse(s.metrics()) as Metrics; } catch { return null; }
}
function statsOf(s: SimLike | null): SimStats {
  return s ? { metrics: parseMetrics(s), linkStats: s.linkStats(), intentLinks: s.intentLinks?.() ?? null } : { metrics: null, linkStats: null, intentLinks: null };
}
function postFrame() {
  if (!scenario) return;
  const vehicles = scenario.vehicles();
  const signals = scenario.signals();
  post({ t: 'frame', time: scenario.time(), vehicles, signals, wall: performance.timeOrigin + performance.now(), rate: running && Number.isFinite(speed) ? speed : 0, epoch }, [vehicles.buffer as ArrayBuffer, signals.buffer as ArrayBuffer]);
}
function postStats() {
  if (!scenario) return;
  const b = comparing ? baselineAt(scenario.time()) : null;
  if (comparing && !b) { statsDue = true; return; }
  statsDue = false;
  const sc = statsOf(scenario);
  const base = b ? b.stats : sc;
  const now = performance.now();
  const achievedSpeed = running && now - winStart >= 900 ? winSim / ((now - winStart) / 1000) : null;
  resetWindow();
  const buffers = new Set<ArrayBuffer>();
  for (const s of b && !b.live ? [sc] : [sc, base]) {
    if (s.linkStats) buffers.add(s.linkStats.buffer as ArrayBuffer);
    if (s.intentLinks) buffers.add(s.intentLinks.buffer as ArrayBuffer);
  }
  post({ t: 'stats', time: scenario.time(), comparing, scenario: sc, baseline: base, achievedSpeed, epoch }, [...buffers]);
  lastStats = now;
}

/** At low multipliers one step is due every STEP/speed seconds; step on that steady cadence instead of in bursts. */
const STEADY_MAX_SPEED = 7.5;
const INSTANT_SLICE_MS = 40;
const INSTANT_CHUNK = 15;
let due = 0;
function tick() {
  timer = null;
  const now = performance.now();
  const dtWall = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  let wait = 33;
  if (scenario && running && isFinishedAt(scenario.time())) { running = false; postStats(); }
  if (scenario && running && !Number.isFinite(speed)) {
    wait = 0;
    try {
      // Whole steps in time-boxed slices, so pausing or choosing another speed takes effect within a slice.
      while (!isFinishedAt(scenario.time()) && performance.now() - now < INSTANT_SLICE_MS) {
        const secs = alignStep(clampStep(scenario.time(), INSTANT_CHUNK), true);
        scenario.step(secs);
        followScenario();
      }
      lastTick = performance.now();
      if (isFinishedAt(scenario.time())) { running = false; due = 0; pending = 0; postFrame(); postStats(); }
      else {
        post({ t: 'progress', time: scenario.time(), epoch });
        if (lastTick - lastStats >= 1000) { postFrame(); lastStats = lastTick; }
      }
    } catch (e) {
      running = false;
      post({ t: 'error', message: `Simulation error: ${(e as Error).message ?? e}` });
    }
  } else if (scenario && running) {
    const steady = speed <= STEADY_MAX_SPEED;
    const interval = (STEP / speed) * 1000;
    let secs = 0;
    if (steady) {
      if (due === 0 || now - due > 4 * interval) due = now;
      if (now >= due - 1) { secs = STEP; due += interval; }
      wait = Math.max(1, due - performance.now());
    } else {
      due = 0;
      pending += dtWall * speed;
      const n = Math.floor(pending / STEP);
      if (n > 0) { secs = alignStep(n * STEP, statsDue || now - lastStats >= 1000); pending -= secs; }
    }
    // Never step past the end of the run, so baseline and scenario cover identical time.
    secs = clampStep(scenario.time(), secs);
    if (secs > 0) {
      try {
        scenario.step(secs);
        followScenario();
        winSim += secs;
        postFrame();
        if (isFinishedAt(scenario.time())) { running = false; pending = 0; due = 0; postStats(); }
      } catch (e) {
        running = false;
        post({ t: 'error', message: `Simulation error: ${(e as Error).message ?? e}` });
      }
    }
    if (statsDue || now - lastStats >= 1000) postStats();
  } else due = 0;
  timer = setTimeout(tick, wait);
}

async function init(msg: Extract<ToWorker, { t: 'init' }>) {
  network = msg.network; demand = msg.demand;
  cfg = { seed: msg.seed, period: msg.period, demandScale: msg.demandScale };
  interventions = msg.interventions; speed = msg.speed; running = msg.running;
  let engine: 'wasm' | 'mock' = 'mock';
  let reason: string | undefined;
  let fingerprint: string | null = null;
  Ctor = MockSimulation as unknown as SimCtor;
  if (!msg.mock) {
    try {
      const mod = pkg as unknown as Record<string, unknown>;
      const key = 'Simulation';
      if (typeof mod[key] !== 'function') throw new Error('WASM package does not export Simulation yet');
      await (mod.default as () => Promise<unknown>)();
      Ctor = mod[key] as SimCtor;
      // Smoke-test the constructor so a broken build falls back instead of failing mid-run.
      const probe = new Ctor(network, demand, JSON.stringify({ ...cfg, initialLoad: false }));
      probe.step(STEP);
      // An older build reports no `modes`; the UI hides mode sections then.
      probe.metrics();
      (probe as SimLike).free?.();
      engine = 'wasm';
      const fp = mod.simulatorFingerprint;
      fingerprint = typeof fp === 'function' ? String((fp as () => string)()) : null;
    } catch (e) {
      reason = (e as Error).message ?? String(e);
      Ctor = MockSimulation as unknown as SimCtor;
    }
  } else reason = 'mock requested';
  post({ t: 'version', fingerprint });
  whileBuilding(() => { rebuild(); lastTick = performance.now(); resetWindow(); postFrame(); postStats(); });
  post({ t: 'ready', engine, reason });
  if (!timer) timer = setTimeout(tick, 33);
}

ctx.onmessage = (ev: MessageEvent<ToWorker>) => {
  const m = ev.data;
  try {
    switch (m.t) {
      case 'init': void init(m); break;
      case 'run': running = m.running; lastTick = performance.now(); due = 0; resetWindow(); postFrame(); postStats(); break;
      case 'speed': speed = m.speed; due = 0; pending = 0; resetWindow(); postFrame(); postStats(); break;
      case 'config':
        epoch++;
        cfg = { ...cfg, period: m.period, demandScale: m.demandScale };
        whileBuilding(() => { rebuild(); pending = 0; resetWindow(); postFrame(); postStats(); }); break;
      case 'interventions': epoch++; interventions = m.list; restart(); break;
      case 'reset': epoch++; restart(); break;
    }
  } catch (e) {
    post({ t: 'error', message: `Worker error: ${(e as Error).message ?? e}` });
  }
};
