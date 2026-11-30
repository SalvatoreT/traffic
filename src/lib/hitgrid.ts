import type { Network } from '../types';

/** Side of a hit-grid cell, meters. */
export const HIT_CELL_M = 100;
/** Past this many cells a query gives up and the caller scans everything. */
const MAX_CELLS = 400;

/** Node and link indexes by grid cell, so a pick looks only at what lies near the point. */
export interface HitGrid { cell: number; nodes: Map<number, number[]>; links: Map<number, number[]> }

const key = (i: number, j: number) => i * 65536 + j;
const add = (m: Map<number, number[]>, k: number, v: number) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

export function buildHitGrid(net: Network, cell = HIT_CELL_M): HitGrid {
  const nodes = new Map<number, number[]>(), links = new Map<number, number[]>();
  net.nodes.forEach((n, i) => add(nodes, key(Math.floor(n.x / cell), Math.floor(n.y / cell)), i));
  net.links.forEach((l, i) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of l.geometry) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let a = Math.floor(x0 / cell); a <= Math.floor(x1 / cell); a++) for (let b = Math.floor(y0 / cell); b <= Math.floor(y1 / cell); b++) add(links, key(a, b), i);
  });
  return { cell, nodes, links };
}

/** Indexes, ascending, of the nodes or links with a point within `r` of (x, y) (and possibly more); null when the query is too wide. */
export function nearIndexes(g: HitGrid, kind: 'nodes' | 'links', x: number, y: number, r: number): number[] | null {
  const pad = r + 1;
  const a0 = Math.floor((x - pad) / g.cell), a1 = Math.floor((x + pad) / g.cell);
  const b0 = Math.floor((y - pad) / g.cell), b1 = Math.floor((y + pad) / g.cell);
  if (!((a1 - a0 + 1) * (b1 - b0 + 1) <= MAX_CELLS)) return null;
  const out = new Set<number>();
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const i of g[kind].get(key(a, b)) ?? []) out.add(i);
  return [...out].sort((p, q) => p - q);
}
