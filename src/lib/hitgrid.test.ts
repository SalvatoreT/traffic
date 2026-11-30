import { describe, expect, it } from 'vitest';
import { buildFixture } from '../fixtures/area';
import { buildHitGrid } from './hitgrid';
import { hitTest } from './selection';

describe('hit grid', () => {
  it('picks what a scan of the whole network picks', () => {
    const net = buildFixture().network;
    const xs = net.nodes.map((n) => n.x), ys = net.nodes.map((n) => n.y);
    const [x0, x1, y0, y1] = [Math.min(...xs) - 50, Math.max(...xs) + 50, Math.min(...ys) - 50, Math.max(...ys) + 50];
    const nodeIds = new Set(net.nodes.filter((_, i) => i % 3 !== 0).map((n) => n.id));
    let seed = 7;
    const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
    for (const cell of [100, 37]) {
      const grid = buildHitGrid(net, cell);
      for (let k = 0; k < 4000; k++) {
        const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
        const tol = [2, 10, 40, 150, 3000][k % 5];
        const o = { nodeTolM: tol * 1.4, linkTolM: tol, nodeIds: k % 2 ? nodeIds : undefined };
        expect(hitTest(net, x, y, { ...o, grid })).toEqual(hitTest(net, x, y, o));
      }
      for (const n of net.nodes) expect(hitTest(net, n.x, n.y, { nodeTolM: 0, linkTolM: 0, grid })).toEqual(hitTest(net, n.x, n.y, { nodeTolM: 0, linkTolM: 0 }));
    }
  });
});
