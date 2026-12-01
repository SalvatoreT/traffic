## 1. Precompute (D1)

- [x] 1.1 `tools/lib/corridor-trace.ts`: the traced hour also returns the run's figures
- [x] 1.2 `tools/precompute-results.ts`: one traced run per period that needs both; shared job queue; `--jobs` default `availableParallelism() - 1`
- [x] 1.3 `data/README.md`: the new default
- [x] 1.4 Diff `--only p1 --force` and `--baselines-only --force` before and after

## 2. Importer (D2)

- [x] 2.1 `tools/lib/network.ts`: one-pass chain merging in scan order
- [x] 2.2 Diff `npx tsx tools/import-osm.ts` outputs before and after

## 3. Demand builder (D3, D4)

- [x] 3.1 `tools/lib/assign.ts`: export `MinHeap`, add `minKey`
- [x] 3.2 `tools/lib/demand-active.ts`: heap Dijkstra with the scan's tie order; randomized comparison with the old scan
- [x] 3.3 `tools/build-demand.ts`: local gate trips grouped by gate
- [x] 3.4 Diff the shipped demand build (`--out-root`, static membership) before and after

## 4. Map (D5)

- [x] 4.1 `src/lib/hitgrid.ts`, `hitTest` and `pickLink` take the grid's candidates
- [x] 4.2 `src/components/MapView.tsx`: build the grid per network; skip unchanged hovers with `hoverRef`
- [x] 4.3 `src/lib/hitgrid.test.ts`

## 5. Checks

- [x] 5.1 `npx vitest run`, `npx tsc --noEmit`, `npm run build`
- [x] 5.2 Lead: decide on the dropped items in D6 together with the worker and protocol changes, then archive (lead, 2026-12-01: all three stay dropped. The bypass hoist would change the simulator fingerprint after round 56 regenerated everything; coalescing the open-proposal messages needs a new worker protocol message, a separate change; the redistribution worker cache would never hit)
