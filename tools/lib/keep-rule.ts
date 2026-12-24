// The keep rule of a calibration round (change noise-aware-keep-rule): is a candidate model no worse than the published one, beyond seed noise? No I/O.
import { geh, GEH_GOOD } from './acceptance';

export const MIN_SEEDS = 20;
export const RESAMPLES = 2000;
/** ASSUMPTION: the usual 5% level, one-sided, for each line by itself (design decision 3). */
export const ALPHA = 0.05;

/** One count line: the stations both sides share, and the flow of every station in every seed run. */
export interface LineData { label: string; stations: { id: string; label: string; counted: number }[]; base: number[][]; cand: number[][] }
export interface Flip { label: string; counted: number; base: number; baseGeh: number; cand: number; candGeh: number; won: boolean }
export interface LineResult {
  label: string; n: number; base: number; cand: number;
  /** Chance of a drop (rise) at least this large between two sides that are the same model. */
  pWorse: number; pBetter: number; worse: boolean; better: boolean;
  /** The smallest drop that would count as worse; null when no drop would. */
  criticalDrop: number | null;
  flips: Flip[];
}

/** Mulberry32: a small seeded generator, so a report can be reproduced. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const passes = (sum: ArrayLike<number>, n: number, counted: number[]): number => {
  let k = 0;
  for (let i = 0; i < counted.length; i++) if (geh(sum[i] / n, counted[i]) < GEH_GOOD) k++;
  return k;
};
const total = (rows: number[][], width: number): Float64Array => {
  const s = new Float64Array(width);
  for (const r of rows) for (let i = 0; i < width; i++) s[i] += r[i];
  return s;
};

/** Every run minus its side's mean, scaled so that resampling a side of n runs keeps the variance of its mean. */
const residuals = (rows: number[][], sum: Float64Array): number[][] => {
  const n = rows.length, scale = n > 1 ? Math.sqrt(n / (n - 1)) : 1;
  return rows.map((r) => r.map((x, i) => (x - sum[i] / n) * scale));
};

/**
 * Bootstrap test of a pass count between two sets of seed runs, with both sides moved to their common mean [EfronTibshirani1993].
 * Whole runs are drawn, which keeps the correlation between stations; p-values are (count + 1) / (resamples + 1) [PhipsonSmyth2010].
 */
export function testLine(d: LineData, resamples = RESAMPLES, alpha = ALPHA, seed = 1): LineResult {
  const counted = d.stations.map((s) => s.counted), w = counted.length, nb = d.base.length, nc = d.cand.length;
  if (!nb || !nc) throw new Error(`${d.label}: a side has no runs`);
  if ([...d.base, ...d.cand].some((r) => r.length !== w || r.some((x) => !Number.isFinite(x)))) throw new Error(`${d.label}: a run has a missing station flow`);
  const sb = total(d.base, w), sc = total(d.cand, w);
  const base = passes(sb, nb, counted), cand = passes(sc, nc, counted), drop = base - cand;
  const common = counted.map((_, i) => (sb[i] + sc[i]) / (nb + nc));
  const rb = residuals(d.base, sb), rc = residuals(d.cand, sc);
  const rnd = seededRandom(seed), drops: number[] = [], sum = new Float64Array(w);
  const draw = (res: number[][]): number => {
    const n = res.length;
    for (let i = 0; i < w; i++) sum[i] = common[i] * n;
    for (let k = 0; k < n; k++) { const r = res[Math.floor(rnd() * n)]; for (let i = 0; i < w; i++) sum[i] += r[i]; }
    for (let i = 0; i < w; i++) sum[i] = Math.max(0, sum[i]);
    return passes(sum, n, counted);
  };
  for (let t = 0; t < resamples; t++) drops.push(draw(rb) - draw(rc));
  const p = (hit: (x: number) => boolean) => (drops.filter(hit).length + 1) / (resamples + 1);
  let criticalDrop: number | null = null;
  for (let k = 1; k <= w && criticalDrop === null; k++) if (p((x) => x >= k) < alpha) criticalDrop = k;
  const pWorse = p((x) => x >= drop), pBetter = p((x) => x <= drop);
  const flips = d.stations.flatMap((s, i) => {
    const b = sb[i] / nb, c = sc[i] / nc, gb = geh(b, s.counted), gc = geh(c, s.counted);
    return gb < GEH_GOOD === gc < GEH_GOOD ? [] : [{ label: s.label, counted: s.counted, base: b, baseGeh: gb, cand: c, candGeh: gc, won: gc < GEH_GOOD }];
  });
  return { label: d.label, n: w, base, cand, pWorse, pBetter, worse: drop > 0 && pWorse < alpha, better: drop < 0 && pBetter < alpha, criticalDrop, flips };
}

export interface GateResult { label: string; base: boolean; cand: boolean; note?: string }
export interface KeepVerdict { verdict: 'keep' | 'reject' | 'no verdict'; reasons: string[]; improved: string[] }

export function keepVerdict(lines: LineResult[], gates: GateResult[], seeds: { base: number; cand: number }): KeepVerdict {
  const improved = lines.filter((l) => l.better).map((l) => l.label);
  if (Math.min(seeds.base, seeds.cand) < MIN_SEEDS) return { verdict: 'no verdict', reasons: [`a verdict needs at least ${MIN_SEEDS} seeds a side; the baseline has ${seeds.base} and the candidate ${seeds.cand}`], improved };
  const reasons = [...lines.filter((l) => l.worse).map((l) => `${l.label} falls from ${l.base} to ${l.cand} of ${l.n} (p ${l.pWorse.toFixed(3)})`), ...gates.filter((g) => g.base && !g.cand).map((g) => `${g.label} fails on the candidate and holds on the baseline`)];
  return { verdict: reasons.length ? 'reject' : 'keep', reasons, improved };
}
