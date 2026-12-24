import { describe, expect, it } from 'vitest';
import { deadEndStreets, distToLine, unreachedDeadEnds, type DeLink, type DeNode } from './lib/dead-ends';

// Invented layout: an arterial through nodes 0 and 1, a 200 m cul-de-sac from 1 to 2, and a residential loop 3-4-5 that has no dead end.
const nodes: DeNode[] = [{ id: 0, x: 0, y: 0 }, { id: 1, x: 100, y: 0 }, { id: 2, x: 100, y: 200 }, { id: 3, x: 300, y: 0 }, { id: 4, x: 400, y: 0 }, { id: 5, x: 350, y: 80 }, { id: 6, x: 0, y: 300, gate: true }];
const both = (a: number, b: number, cls: string, geometry?: [number, number][]): DeLink[] => [{ from: a, to: b, class: cls, geometry }, { from: b, to: a, class: cls, geometry: geometry && [...geometry].reverse() }];
const links: DeLink[] = [...both(0, 1, 'primary'), ...both(1, 3, 'primary'), ...both(1, 2, 'residential', [[100, 0], [100, 200]]), ...both(3, 4, 'residential'), ...both(4, 5, 'residential'), ...both(5, 3, 'residential'), ...both(6, 0, 'residential')];

describe('dead-end streets', () => {
  it('finds the closed end of a residential cul-de-sac and its street, and skips gates and loops', () => {
    const ends = deadEndStreets(nodes, links);
    expect(ends.map((d) => d.node.id)).toEqual([2]);
    expect(ends[0].line).toEqual([[100, 0], [100, 200]]);
  });
  it('measures the distance from a point to the street, not to its end', () => {
    expect(distToLine([180, 100], [[100, 0], [100, 200]])).toBe(80);
    expect(distToLine([100, 260], [[100, 0], [100, 200]])).toBe(60);
  });
  it('keeps only the dead ends no centroid reaches within the radius, on the same side when the side rule holds', () => {
    const ends = deadEndStreets(nodes, links);
    expect(unreachedDeadEnds(ends, [{ x: 180, y: 20, inside: false }], 150, true).map((d) => d.node.id)).toEqual([2]);
    expect(unreachedDeadEnds(ends, [{ x: 150, y: 220, inside: false }], 150, true)).toEqual([]);
    expect(unreachedDeadEnds(ends, [{ x: 150, y: 220, inside: true }], 150, true).map((d) => d.node.id)).toEqual([2]);
    expect(unreachedDeadEnds(ends, [{ x: 150, y: 220, inside: true }], 150, false)).toEqual([]);
  });
});
