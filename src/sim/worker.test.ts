import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { buildFixture } from '../fixtures/area';
import type { Intervention } from '../types';
import type { FromWorker, SimCtor, SimLike, ToWorker } from './protocol';

const pkgDir = resolve(import.meta.dirname, 'pkg');
const built = existsSync(resolve(pkgDir, 'traffic_sim_bg.wasm')) && readFileSync(resolve(pkgDir, 'traffic_sim.js'), 'utf8').includes('simulatorFingerprint');
const d = built ? describe : describe.skip;

type Stats = Extract<FromWorker, { t: 'stats' }>;
type Frame = Extract<FromWorker, { t: 'frame' }>;

d('live worker', () => {
  const bundle = buildFixture();
  const network = JSON.stringify(bundle.network), demand = JSON.stringify(bundle.demand);
  const period = bundle.demand.periods[0].id;
  const seed = 3;
  afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('shows the same baseline and scenario at every time as runs built and stepped from zero, across edits', async () => {
    const pkg = (await import('./pkg/traffic_sim.js')) as unknown as { initSync(o: { module: BufferSource }): unknown; Simulation: SimCtor };
    pkg.initSync({ module: readFileSync(resolve(pkgDir, 'traffic_sim_bg.wasm')) });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
    const got: FromWorker[] = [];
    const scope: { postMessage(m: FromWorker): void; onmessage: ((ev: { data: ToWorker }) => void) | null } = { postMessage: (m) => got.push(m), onmessage: null };
    vi.stubGlobal('self', scope);
    await import('./worker');
    const send = (m: ToWorker) => scope.onmessage!({ data: m });
    const run = (ms: number) => vi.advanceTimersByTimeAsync(ms);

    const a: Intervention[] = [{ type: 'modal_filter', link: 0 }];
    const b: Intervention[] = [{ type: 'modal_filter', link: 0 }, { type: 'one_way', link: 4 }];
    const lists: Intervention[][] = [];
    send({ t: 'init', network, demand, mock: false, period, demandScale: 1, seed, interventions: a, speed: 5, running: true });
    lists.push(a);
    await run(30_000);
    send({ t: 'interventions', list: b }); lists.push(b);
    await run(12_000);
    send({ t: 'speed', speed: 20 });
    await run(20_000);
    send({ t: 'interventions', list: a }); lists.push(a);
    await run(5_000);
    send({ t: 'speed', speed: 1 });
    await run(4_000);
    send({ t: 'run', running: false });
    send({ t: 'run', running: true });
    send({ t: 'speed', speed: Infinity });
    await run(3_000);
    send({ t: 'reset' }); lists.push(a);
    send({ t: 'run', running: true });
    send({ t: 'speed', speed: 60 });
    await run(8_000);
    send({ t: 'interventions', list: [] }); lists.push([]);
    await run(3_000);
    vi.clearAllTimers();

    expect(got.find((m) => m.t === 'ready')).toMatchObject({ engine: 'wasm' });
    expect(got.filter((m) => m.t === 'error')).toEqual([]);
    const stats = got.filter((m): m is Stats => m.t === 'stats');
    const frames = got.filter((m): m is Frame => m.t === 'frame');
    for (let e = 0; e < lists.length; e++) expect(stats.some((s) => s.epoch === e), `stats of run ${e}`).toBe(true);
    expect(stats.some((s) => s.epoch === 1 && s.time > 200)).toBe(true);
    expect(stats.some((s) => s.epoch === 2 && s.time === 3600)).toBe(true);
    expect(stats.some((s) => s.epoch === 3 && s.time > 300)).toBe(true);

    const make = (ivs: Intervention[]): SimLike => new pkg.Simulation(network, demand, JSON.stringify({ seed, period, demandScale: 1, interventions: ivs }));
    const bits = (x: Float32Array | null | undefined) => (x ? Array.from(new Uint32Array(x.buffer, x.byteOffset, x.length)) : null);
    for (let e = 0; e < lists.length; e++) {
      const scen = make(lists[e]);
      const base = make([]);
      const at = (s: SimLike, t: number) => { expect(s.time()).toBeLessThanOrEqual(t); s.step(t - s.time()); };
      const mine = [...stats.filter((s) => s.epoch === e).map((s) => ({ t: s.time, s })), ...frames.filter((f) => f.epoch === e).map((f) => ({ t: f.time, f }))]
        .sort((x, y) => x.t - y.t);
      for (const m of mine) {
        at(scen, m.t);
        if ('f' in m && m.f) {
          expect(bits(m.f.vehicles)).toEqual(bits(scen.vehicles()));
          expect(Array.from(m.f.signals)).toEqual(Array.from(scen.signals()));
          continue;
        }
        const s = m.s!;
        expect(s.comparing).toBe(lists[e].length > 0);
        expect(s.scenario.metrics).toEqual(JSON.parse(scen.metrics()));
        expect(bits(s.scenario.linkStats)).toEqual(bits(scen.linkStats()));
        if (!s.comparing) continue;
        at(base, m.t);
        expect(s.baseline.metrics).toEqual(JSON.parse(base.metrics()));
        expect(bits(s.baseline.linkStats)).toEqual(bits(base.linkStats()));
        expect(bits(s.baseline.intentLinks)).toEqual(bits(base.intentLinks?.() ?? null));
      }
      scen.free?.(); base.free?.();
    }
  }, 300_000);
});
