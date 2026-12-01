## Context

Initial loading (change baseline-calibration) builds a probe for each new loaded-cost cell: the run's own settings without interventions, select links or trace, placed and settled for `INITIAL_SETTLE_S`. Its measured link and movement times become the costs the run's placement routes on. `explore` already shares one cell per period and seed across all scenarios of a study, and the test `shared_loaded_costs_reproduce_independent_scenario_runs` checks that the scenario that fills the cell does not change later runs.

Profile of one `Simulation::new` (Rockridge, PM peak, seed 1, 4-core container): prepare 770 ms (signal plans from estimated flows 600 ms, curb blocks 134 ms, topology 15 ms), probe placement and settle 1,350 ms, the run's own placement and settle 1,130 ms. The probe's sidewalk Dijkstras take about 240 ms of its settle.

The work had one hard constraint, set by the lead session: results must not change by a single bit, natively or in WASM.

## Decisions

### D1: Walking routes are shared, read-only, by every run of a cell

A walking route is `walk(origin, distances_to(dest))` on the sidewalk graph, which `PedWorld::build` derives from the network and topology alone. Interventions do not touch it. So a cached route equals a computed one, whichever run computed it. The probe's routes move into an `Arc` in the cell. Each run looks there first, then in its own map, and computes what neither holds as before. The old code moved the probe's routes and pending origins into the first run only, so later runs repeated the Dijkstras.

### D2: Curb blocks are shared by every run of a cell

`assign_curbs` routes the flows on free-flow costs of the network without interventions, before the scenario's effective network exists, so the blocks depend only on the inputs and the period, seed, scale and local cost factor. Those are part of the cell's key. The first run to prepare fills the cell, and the rest copy. The probe keeps copying from its parent.

### D3: The cell's key is the probe's settings

`LoadedCosts::probe_config` names what the probe ignores: interventions, select links and trace. `SharedStudy` keys its cells by the JSON of that config, so any other setting (seed, period, demand scale, route-choice settings, `initialLoad`) gets its own cell. Over-keying only costs a probe. `explore` keeps its (period, seed) key, because its runner fixes every other setting.

### D4: `reset` and the WASM constructor reuse cells

A simulation keeps its cell, and `reset` rebuilds with it, so a restart no longer runs a probe. `SharedStudy` keeps the last network and demand strings and their parsed form. A construction with the same strings skips parsing and reuses the cell of its probe setting, and other strings replace the cache. It holds at most four cells and drops the oldest. The JS API is unchanged, so `worker.ts`, `redistribution.worker.ts` and the precompute tools benefit without edits.

### D5: Network, demand and topology stay owned

Sharing them through `Arc` would save the clones (2.5 ms each) and `Topo::new` (15 ms): under 1% of a 1.7 s explore setup. It would also change field types used across `sim.rs`, which other changes are editing now. Not done.

### D6: Build flags not adopted

Measured on the same container (x86-64, Node 22 for WASM; best of three):

| Build | Native construct / 1,800 s steps | WASM construct / 1,800 s steps | .wasm raw / gzip |
| --- | --- | --- | --- |
| current (`lto`, default codegen units, no wasm-opt) | 3,090 / 7,652 ms | 4,401 / 8,647 ms | 1,198,173 / 378,585 B |
| `codegen-units = 1` | 3,245 / 8,071 ms | 4,607 / 9,030 ms | 1,044,554 / 359,670 B |
| `wasm-opt -O3` | n/a | 4,307 / 8,903 ms | 931,198 / 368,860 B |
| both | n/a | 4,631 / 8,985 ms | 866,465 / 346,522 B |

`codegen-units = 1` made native runs 3 to 5% slower, and neither flag made WASM steps faster. Every variant matched native bit for bit (`check:wasm`, PM 300 s seed 1 and AM 1,800 s seed 2). With `wasm-opt = false` removed, wasm-pack 0.13.1 failed the build here: its own downloader could not fetch Binaryen from GitHub through the session proxy, though curl could. That is a likely reason the flag was set, though the repository does not record one. Whether Cloudflare Workers Builds can fetch it was not checked. The only gain is about 10 KB gzipped, so the flags stay as they are. The audit's M3 figures may differ on ARM.

## Risks

- A setting that changes the probe's output but is missing from the key would make a shared cell wrong. D3 keys on every config field except the three the probe already clears, and the tests below compare shared runs against runs built alone.

## Verification

- `parity` PM 3,600 s seed 1 and AM 1,800 s seed 2: byte-identical to the starting commit.
- `calibrate --period pm_peak --minutes 60 --seed 1`: identical report apart from the wall-time line and the simulator fingerprint.
- A reduced `explore` search (PM, seeds 1-2, depth 2, 5-minute runs, confirm seed 101): identical proposals file and report apart from the fingerprint and wall times.
- `check:wasm`: the WASM traced run now takes its probe from the cache and still matches native.
- On the real data, runs built through one `SharedStudy` (scenario with interventions, baseline, traced baseline, other seed) and a reset run with new interventions match fresh runs in metrics, vehicles, link stats and trace bit for bit. The unit test `shared_study_and_reset_reproduce_independent_runs` covers the same on a test corridor with pedestrian flows.
