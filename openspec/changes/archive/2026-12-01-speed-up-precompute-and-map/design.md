## Context

The audit listed speedups for the precompute, the importer, the demand builder and the map, with figures measured on an M3 Pro. The lead's rule for this change: every output stays bit-identical, so each speedup was checked by diffing outputs made before and after it in a 4-thread cloud container. Bug fixes from the same audit land in other changes; `src/sim/worker.ts`, `protocol.ts`, `client.ts`, `tools/precompute-redistribution.ts` and `tools/lib/network.ts` lines 590 to 725 belong to them and are not touched here.

## Decisions

### D1. One traced baseline per period in `data:results`

Tracing only reads simulator state and draws no random numbers (`crates/sim/src/sim/trace.rs`; test `tracing_changes_nothing_a_run_computes`), so a traced hour gives the same metrics, link stats and intent tallies as an untraced one. When a period needs both the baseline figures and the corridor table, the precompute now runs it once, traced, and takes both from that run. The traced run steps one second at a time instead of fifteen; the simulator accumulates whole 0.25 s steps either way, so the results do not depend on it.

Effect on the existing check: in such a run, the comparison of the traced run's through cars with the baseline's compares the run with itself. The check still runs when the baseline comes from an earlier run (only the corridor settings changed), and the Rust test above covers the traced and untraced equality. The spec now says where the baseline figures come from.

Workers take the next job from a shared queue instead of a fixed round-robin split, and `--jobs` defaults to `os.availableParallelism() - 1`. Results are keyed by job, so the order in which they finish changes nothing.

Measured (4 threads): `--baselines-only --force` 57 s to 27 s (six simulations to three); `--only p1 --force` 56 s to 48 s. All 26 result files and `baseline-intents.json` are byte-identical apart from `computed`.

### D2. Degree-2 chain merging in one pass (`tools/lib/network.ts`)

The old loop rebuilt the in/out index and rescanned `graph` from its first node after every merge. The merged link's attributes depend on the order of merges (hump offsets are rounded at each join, and bike lane and sidewalk majorities are taken pair by pair), so the new loop keeps that order exactly: a min-heap of each node's position in `graph`, popping the lowest node that can merge. A merge changes only which links touch its two outer nodes, so only those are pushed again; a node that cannot merge when popped can become mergeable only through such a change. Per-node link lists stay in the order of `links`, because merged links are appended to both.

Measured on Rockridge: the loop takes 8 ms instead of 258 ms (the audit's 6.7 s did not reproduce here); the whole import 1.1 s to 0.85 s. `network.json`, `basemap.json` and `areas.json` are byte-identical.

### D3. Heap Dijkstra for walking and biking (`tools/lib/demand-active.ts`)

The router's tree scanned every node per step and settled the one with the least distance, the lowest index on ties. It now uses the existing `MinHeap` from `tools/lib/assign.ts` (exported, plus a `minKey` getter). That heap breaks ties arbitrarily, and the settle order decides `via` when two predecessors give the same distance, so the tree pops every entry tied at the least distance and settles the lowest index first. A randomized comparison against the old scan (94,767 trees on graphs with integer, zero and fractional weights) found no difference in `dist` or `via`; a variant without the tie rule differed in 20,881.

### D4. Local gate trips indexed by gate (`tools/build-demand.ts`)

The cap on local gate use filtered all local gate trips twice per gate. They are now grouped by gate once, in their original order, so the sums add the same values in the same order. Each trip belongs to one gate, so scaling one gate's trips cannot change another gate's sum.

D3 and D4 were checked together by building the shipped demand before and after with `--out-root` (static membership: the membership files from R2 were made for an earlier demand config, so they were moved aside for both builds). All eight output files are byte-identical, and the build took 9 min 45 s instead of 11 min 43 s. The router alone went from 3.4 ms to 0.54 ms per tree on Rockridge.

### D5. Map picking from a grid (`src/lib/hitgrid.ts`, `src/components/MapView.tsx`)

`buildHitGrid` indexes nodes by cell and links by every cell their bounding box touches (100 m cells), once per network. `hitTest` takes the optional grid, asks it for the nodes and links within the pick radius plus 1 m, and runs the unchanged tests over them in ascending index order, so ties resolve as before (later node wins at equal distance, first link wins). A query wider than 400 cells scans everything. Any link within the radius has a point in its bounding box within the radius, so it is always a candidate.

`hoverRef` now holds the hit the hover layer shows and the props it was drawn with. A mouse move with the same hit under the same props returns before rebuilding the GeoJSON, setting state or the cursor; `clearHover` resets it. Keyboard and screen-reader paths do not use this code.

Measured: `hitTest` 346 µs to 11 µs per call on Rockridge, no differences over 20,000 random points; `src/lib/hitgrid.test.ts` checks the same on the fixture network.

### D6. Dropped

- Hoisting `period_network` and `Topo::new` out of the bypass search (`crates/sim/src/explore/bypass.rs`). It worked (`search_bench coverage` identical, supplement 9.4 s to 6.9 s), but it has to change `crates/sim/src/redistribution.rs`, which the simulator fingerprint covers. A new fingerprint invalidates every stored result and the membership evidence until they are rerun, which costs far more than 2.5 s per search. It belongs with the next change that alters the simulator anyway. The witness search was not bounded.
- Coalescing the `config` and `interventions` messages when a proposal opens (`src/App.tsx`). Two restarts go out because the worker protocol has no message that sets both; merging them needs `protocol.ts` and `worker.ts`, which the fix sessions own. Deferring the eager builds while a stored result shows, without that message, would delay the build on a stored-result miss by the fetch time and leaves the worker out of step with the page across run, speed, reset and back-navigation paths, so it is not a pure speedup on its own.
- Caching the baseline trace in `src/sim/redistribution.worker.ts`. `Redistribution.tsx` creates a fresh worker for every graph query and every run, and one run already computes one baseline per seed, so a cache inside the worker would never hit. Reusing the worker would hold up to ten baseline traces in browser memory.

## Risks

- D1 makes the traced and untraced equality a property the precompute relies on rather than checks in every run; the Rust test guards it.
- D5 adds a per-network grid (about 7 ms to build on Rockridge) held as long as the map shows that network.
