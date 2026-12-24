export interface DeNode { id: number; x: number; y: number; gate?: boolean; inStudyArea?: boolean }
export interface DeLink { from: number; to: number; class: string; geometry?: string | [number, number][] }
export interface DeadEnd { node: DeNode; line: [number, number][] }

const polyline = (l: DeLink, a: DeNode, b: DeNode): [number, number][] => {
  const g = typeof l.geometry === 'string' ? (JSON.parse(l.geometry) as [number, number][]) : l.geometry;
  return g && g.length >= 2 ? g : [[a.x, a.y], [b.x, b.y]];
};

/** Non-gate nodes whose every link is residential and leads to one neighbor (the closed end of a cul-de-sac), with the street that leads to them. */
export function deadEndStreets(nodes: DeNode[], links: DeLink[]): DeadEnd[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const inc = new Map<number, DeLink[]>();
  for (const l of links) for (const n of [l.from, l.to]) (inc.get(n) ?? inc.set(n, []).get(n)!).push(l);
  const out: DeadEnd[] = [];
  for (const n of nodes) {
    const ls = inc.get(n.id) ?? [];
    if (n.gate || !ls.length || ls.some((l) => l.class !== 'residential')) continue;
    const nb = new Set(ls.map((l) => (l.from === n.id ? l.to : l.from)));
    if (nb.size !== 1) continue;
    const other = byId.get([...nb][0]);
    if (other) out.push({ node: n, line: polyline(ls[0], byId.get(ls[0].from)!, byId.get(ls[0].to)!) });
  }
  return out;
}

export function distToLine([px, py]: [number, number], line: [number, number][]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx - px, ay + t * dy - py));
  }
  return best;
}

/** Dead ends that no census block centroid reaches within `r`: in the spread rule they would carry no trip ends although the land along them has its only access there. */
export function unreachedDeadEnds(ends: DeadEnd[], centroids: { x: number; y: number; inside: boolean }[], r: number, sideRule: boolean): DeadEnd[] {
  return ends.filter((d) => !centroids.some((c) => (!sideRule || c.inside === !!d.node.inStudyArea) && Math.hypot(c.x - d.node.x, c.y - d.node.y) <= r));
}
