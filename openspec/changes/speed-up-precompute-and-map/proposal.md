## Why

An external performance audit named slow spots in the precompute, the OSM importer, the demand builder and the map. Each one does work that does not change its output: a second baseline run per period, a fixed split of jobs across two workers, a full rescan of the network after every chain merge, a linear-scan Dijkstra, a scan of every local trip per gate, and a scan of the whole network on every mouse move. The lead asked for pure speedups: every output stays the same to the bit.

## What changes

- `npm run data:results` runs one traced hour for a period that needs both the baseline figures and the corridor table, instead of a traced and an untraced hour. Workers take the next job from a shared queue, and `--jobs` defaults to one fewer than the CPU threads (it was 2).
- The OSM importer merges degree-2 chains in one pass over a queue ordered like its old scan, with link lists kept up to date, so the merges happen in the same order.
- The walking and biking router uses the existing binary heap, settling nodes in the same order as the scan it replaces (least distance, then lowest index).
- The demand builder indexes the local gate trips by gate before capping them.
- The map picks nodes and links from a 100 m grid and leaves the hover layer, label and cursor alone while the pointer stays on the same feature.

Dropped after measuring or reading the code (see `design.md`): hoisting the period network out of the bypass search, the coalesced proposal-open dispatch in `App.tsx`, and a baseline cache in the redistribution worker.

## Impact

- Capability `proposals`: the baseline-by-reason requirement says where a period's baseline figures come from when its corridor table is computed in the same run.
- Code: `tools/precompute-results.ts`, `tools/lib/corridor-trace.ts`, `tools/lib/network.ts`, `tools/lib/assign.ts`, `tools/lib/demand-active.ts`, `tools/build-demand.ts`, `src/lib/hitgrid.ts`, `src/lib/selection.ts`, `src/lib/geom.ts`, `src/components/MapView.tsx`, `data/README.md`.
- No generated file changes. The simulator sources are untouched, so the fingerprint and every stored result stay valid.
