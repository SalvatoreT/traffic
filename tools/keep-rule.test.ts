import { describe, expect, it } from 'vitest';
import { ALPHA, keepVerdict, MIN_SEEDS, seededRandom, testLine, type LineData, type LineResult } from './lib/keep-rule';

/** Invented seed runs: every station has a mean flow and the same spread on both sides. */
const runs = (means: number[], sd: number, n: number, seed: number): number[][] => {
  const rnd = seededRandom(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  return Array.from({ length: n }, () => means.map((m) => Math.max(0, m + sd * normal())));
};
const line = (counted: number[], base: number[][], cand: number[][]): LineData => ({ label: 'line', stations: counted.map((c, i) => ({ id: `s${i}`, label: `Station ${i}`, counted: c })), base, cand });
// GEH 5 against a count of 100 is a flow of about 156, so these stations sit on the limit.
const counted = Array(20).fill(100), edge = Array(20).fill(156), fine = Array(20).fill(105), off = Array(20).fill(190);

describe('bootstrap test of a pass count', () => {
  it('rejects a model against itself at about the chosen level, though its stations change sides', () => {
    let worse = 0, moved = 0;
    const T = 200;
    for (let t = 0; t < T; t++) {
      const r = testLine(line(counted, runs(edge, 20, 20, 2 * t + 1), runs(edge, 20, 20, 2 * t + 2)), 200);
      if (r.worse) worse++;
      if (r.cand < r.base) moved++;
    }
    expect(moved / T).toBeGreaterThan(0.3);
    expect(worse / T).toBeLessThanOrEqual(2 * ALPHA);
  });
  it('finds a real loss, names the stations and says which drop would have counted', () => {
    const cand = [...off.slice(0, 6), ...fine.slice(6)];
    const r = testLine(line(counted, runs(fine, 10, 20, 1), runs(cand, 10, 20, 2)));
    expect([r.base, r.cand, r.worse, r.better]).toEqual([20, 14, true, false]);
    expect(r.flips).toHaveLength(6);
    expect(r.flips.every((q) => !q.won)).toBe(true);
    expect(r.criticalDrop).toBeLessThanOrEqual(6);
  });
  it('finds a loss that moves many stations together across the limit', () => {
    const r = testLine(line(counted, runs(fine, 10, 20, 1), runs(off, 10, 20, 2)));
    expect([r.base, r.cand, r.worse]).toEqual([20, 0, true]);
  });
  it('finds a real gain, which is never a loss', () => {
    const r = testLine(line(counted, runs(off, 10, 20, 1), runs(fine, 10, 20, 2)));
    expect([r.worse, r.better]).toEqual([false, true]);
  });
  it('keeps identical sides, never gives p = 0, and the same answer twice', () => {
    const same = runs(edge, 20, 20, 3), d = line(counted, same, same);
    expect(testLine(d).worse).toBe(false);
    const real = line(counted, runs(fine, 5, 20, 1), runs(off, 5, 20, 2));
    expect(testLine(real, 100).pWorse).toBeCloseTo(1 / 101, 10);
    expect(testLine(real)).toEqual(testLine(real));
  });
  it('refuses a run with a missing flow', () => {
    expect(() => testLine(line([100], [[NaN]], [[100]]))).toThrow(/missing station flow/);
  });
});

describe('verdict', () => {
  const l = (o: Partial<LineResult>): LineResult => ({ label: 'PM recent fitted', n: 89, base: 84, cand: 83, pWorse: 0.4, pBetter: 0.8, worse: false, better: false, criticalDrop: 4, flips: [], ...o });
  const seeds = { base: MIN_SEEDS, cand: MIN_SEEDS };
  it('keeps a candidate that loses a station within the noise', () => {
    expect(keepVerdict([l({})], [], seeds)).toEqual({ verdict: 'keep', reasons: [], improved: [] });
  });
  it('rejects a line that is worse and a gate that only the baseline passes', () => {
    const v = keepVerdict([l({ worse: true, cand: 78, pWorse: 0.002 })], [{ label: 'D5', base: true, cand: false }, { label: 'D16', base: false, cand: false }], seeds);
    expect(v.verdict).toBe('reject');
    expect(v.reasons).toHaveLength(2);
  });
  it('gives no verdict on fewer than 20 seeds, however large the drop', () => {
    expect(keepVerdict([l({ worse: true })], [], { base: 20, cand: 10 }).verdict).toBe('no verdict');
  });
});
