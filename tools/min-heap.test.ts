import { describe, expect, it } from 'vitest';
import { MinHeap } from './lib/assign';

// The array-backed heap the typed one replaced: same sift rules, so the same pop order on ties.
class ArrayHeap {
  k: number[] = []; v: number[] = [];
  push(key: number, val: number) {
    const { k, v } = this;
    let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; }
  }
  pop(): [number, number] {
    const { k, v } = this;
    const top: [number, number] = [k[0], v[0]];
    const lk = k.pop()!, lv = v.pop()!;
    if (k.length) {
      k[0] = lk; v[0] = lv;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < k.length && k[l] < k[m]) m = l;
        if (r < k.length && k[r] < k[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m;
      }
    }
    return top;
  }
}

describe('MinHeap', () => {
  it('pops in the order of the array-backed heap, ties included', () => {
    let s = 12345;
    const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
    const a = new MinHeap(), b = new ArrayHeap();
    let val = 0;
    for (let step = 0; step < 20000; step++) {
      if (a.size && rnd() < 0.45) {
        const x = b.pop();
        expect(a.size).toBe(b.k.length + 1);
        const v = a.take();
        expect([a.topKey, v]).toEqual(x);
      } else {
        const key = Math.floor(rnd() * 20) / 4;
        a.push(key, val); b.push(key, val); val++;
      }
    }
    while (a.size) expect(a.pop()).toEqual(b.pop());
  });
});
