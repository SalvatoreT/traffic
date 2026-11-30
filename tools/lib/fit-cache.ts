// Disk cache for the static fit that anchors the ceilings (demand-fit.ts). The membership loop sets TRAFFIC_FIT_CACHE: the static fit of a view and period
// has the same inputs on every pass, so passes after the first read it back. The key hashes every argument and the source of tools/lib and the node delays
// the router reads, so a change to any of them misses. Values are stored as Float64 bytes, so they come back bit for bit.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeFileAtomic } from './atomic';

let codeHash: string | undefined;
function sourceHash(): string {
  if (codeHash) return codeHash;
  const h = createHash('sha256');
  const lib = new URL('.', import.meta.url).pathname;
  for (const f of readdirSync(lib).filter((x) => x.endsWith('.ts')).sort()) h.update(f).update('\0').update(readFileSync(join(lib, f))).update('\0');
  h.update(readFileSync(new URL('../../crates/sim/data/node-delays.json', import.meta.url)));
  return (codeHash = h.digest('hex'));
}

const encode = (_k: string, v: unknown): unknown => {
  if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? v : `#${Object.is(v, -0) ? '-0' : String(v)}`;
  if (typeof v === 'string') return `$${v}`;
  if (v === undefined) return '#undefined';
  if (typeof v === 'function') throw new Error('fit cache: a function in the key');
  if (v instanceof Set) return { set: [...v] };
  if (v instanceof Map) return { map: [...v] };
  if (ArrayBuffer.isView(v)) return { [v.constructor.name]: Array.from(v as unknown as ArrayLike<number>) };
  return v;
};

export function cacheKey(parts: unknown[]): string {
  return createHash('sha256').update(sourceHash()).update(JSON.stringify(parts, encode)).digest('hex');
}

const toB64 = (a: number[]) => Buffer.from(Float64Array.from(a).buffer).toString('base64');
const fromB64 = (s: string) => { const b = Buffer.from(s, 'base64'); return Array.from(new Float64Array(b.buffer, b.byteOffset, b.length / 8)); };

/** `compute()` once per key: the number arrays and number records of the result are kept exactly. */
export function cachedNumbers<T extends { volume: number[]; totals: Record<string, Record<string, number>> }>(dir: string | undefined, parts: unknown[], compute: () => T): T {
  if (!dir) return compute();
  const file = join(dir, `${cacheKey(parts)}.json`);
  if (existsSync(file)) {
    const j = JSON.parse(readFileSync(file, 'utf8')) as { volume: string; totals: [string, string[], string][] };
    const totals: Record<string, Record<string, number>> = {};
    for (const [t, ks, vs] of j.totals) { const v = fromB64(vs); totals[t] = Object.fromEntries(ks.map((k, i) => [k, v[i]])); }
    return { volume: fromB64(j.volume), totals } as T;
  }
  const r = compute();
  mkdirSync(dir, { recursive: true });
  writeFileAtomic(file, JSON.stringify({ volume: toB64(r.volume), totals: Object.entries(r.totals).map(([t, o]) => [t, Object.keys(o), toB64(Object.values(o))]) }));
  return { volume: r.volume, totals: r.totals } as T;
}
