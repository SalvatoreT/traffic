## Why

An external audit timed the membership loop (`tools/membership-loop.ts`) at 63 minutes for three passes on an Apple M3 Pro, with more than 95% of that time in `tools/build-demand.ts`, which runs on one thread. The loop builds both demand views on every pass, so the demand build sets the pace of every calibration round. Any speedup has to leave every generated file byte-identical: the demand files, the fit reports, the stations file and the membership files are calibration evidence tied to their hashes.

## What Changes

- The static assignment's priority queue (`MinHeap` in `tools/lib/assign.ts`) keeps its keys and values in growable typed arrays and pops without allocating a tuple. It uses the same sift rules, so ties pop in the same order.
- The visited set of a route walk (`walkRoute`, `walkToLink`) becomes a generation-stamped `Int32Array` in place of a `Set` per route.
- `membership` in `tools/lib/fit-counts.ts` indexes the constraints with an explicit per-flow membership once, by flow, instead of scanning every such constraint for every flow.
- The static fit that anchors the ceilings returns once its volumes are fitted. It skips the two reloads and the report tables that nothing reads.
- `build-demand.ts` fits each period in a worker thread of its own (`FIT_WORKERS=0` keeps them in the main thread).
- The membership loop builds the shipped and training views side by side from pass 1 on, and checks them in view order. It builds `fingerprint` and `pedestrian_routes` once and the builds run them from `target/release`. Standalone builds still go through `cargo run`.
- The loop caches the static fit of each view and period on disk (`<loop dir>/fit-cache`), keyed by a hash of every input and of the source of `tools/lib`, so passes after the first read it back.
- No requirement changes, so there is no spec delta. Three audit items were measured or examined and dropped; `design.md` gives the reasons.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The loop's steps, outputs and checks are unchanged; only the order in which the two builds of a pass run changes.

## Impact

`tools/lib/assign.ts`, `tools/lib/fit-counts.ts`, `tools/lib/demand-fit.ts`, `tools/build-demand.ts`, `tools/membership-loop.ts`, `tools/lib/membership-loop-run.ts`, and two new modules, `tools/lib/fit-period-worker.ts` and `tools/lib/fit-cache.ts`. No change to the simulator, the data files, the UI or the published outputs.
