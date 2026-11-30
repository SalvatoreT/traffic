## Context

The lead session asked for four speedups from an external audit, with one hard rule: no result may change by a single bit, natively or in WASM. Each speedup below was checked against output recorded on the starting commit.

## Decisions

### Live worker: keep the baseline

- A baseline run depends only on the network, the demand, the period, the demand scale and the seed. The worker keys it on period, demand scale and seed (network and demand are fixed for a worker) and keeps it across `interventions`, `reset` and same-key `config` messages.
- State depends on simulated time alone. `Simulation::step` adds the requested seconds to a remainder and takes whole `DT` steps; every step the worker asks for is a multiple of 0.25 s, which floating point holds exactly, and the observers (`metrics`, `linkStats`, `intentLinks`) take `&self`. So a baseline stepped to `t` in any chunks equals one stepped to `t` in the old lockstep.
- Stats are kept for each whole second up to `SNAPSHOT_MAX_S` = 600 s: about 70 KB each on the study area (4,411 links times 4 floats), about 45 MB at most. Keeping all 3,600 seconds would take about 250 MB, too much for a phone. Delta encoding saved little (72% of values unchanged after 1 s).
- The baseline is never stepped back. While it is ahead of the scenario, stats are posted only at whole seconds, where kept stats exist. Fast speeds and Max stop a step at the next whole second while stats are due; this changes the chunking of `step` calls, never the state. When the scenario catches up, the baseline steps along with it again.
- A pause or speed change at a fraction of a second during a replay cannot be served, so the last stats stay until the run moves on (at most 0.75 simulated s at the steady speeds). Values never mix times. The lead's rule was identical figures at each simulated time; refresh timing was never deterministic, since it follows wall-clock ticks.
- A baseline past 600 s is rebuilt at the next restart (the old cost). The kept stats stay valid for the rebuilt run.
- Only one baseline is cached; another period or demand scale drops it, since a WASM simulation of the study area is large.

### WASM: share the loaded-cost probe
- Superseded at merge: change speed-up-study-setup already routes the WASM constructor and `reset` through a shared `SharedStudy` cell (parsed inputs, loaded costs, curb blocks, walking routes), so this branch's own `wasm.rs` cache was dropped in favor of it. The bullets below describe the dropped version.

- `Simulation::adopt_loaded_costs` runs a probe without interventions, select links or tracing, and `explore` already shares its `LoadedCosts` cell across scenarios of one seed (`shared_loaded_costs_reproduce_independent_scenario_runs`). The WASM wrapper now does the same. A cell is shared by every simulation whose network, demand and configuration match once `interventions`, `selectLinks` and `trace` are removed. At most 16 cells are kept, least recently used first out.
- `reset` used `Simulation::reset`, which calls `from_parts` and runs the probe again. The wrapper keeps the parsed network, demand, configuration and current interventions and rebuilds with `Simulation::build` and the shared cell. The app never registers corridor counters, the one other thing `Simulation::reset` carries over. `sim.rs` itself is untouched here: other sessions are editing its setup code.
- Checked against the old WASM build on the study area: same frames and stats after builds, edits and resets.

### Access check

- `check_access_for` needs only three things from `Eff::derive`: `closed`, `mv_ok` and `invalid_ivs`. `Closures::derive` repeats those rules (modal filters on links, nodes and legs, one-way, turn bans, diagonal diverters) and folds them into one movement mask, starting from the period's `mv_ok` without interventions, which `Study` keeps per period. The mask is also false where either link of a movement is closed, the two tests `reach` made on each edge.
- `AccessGraph`, built once per study, holds each movement's links, the movements into each link (CSR, movement order) and the gate links. The reachability sets do not depend on visiting order.
- Slow Streets expand to `speed_limit` only, which never changes access, so the check writes out ban sets (`bansets::flatten`) and skips `street::expand`.
- `closures_match_eff_derive` compares `Closures` with `Eff::derive` on the link fixture for every link, node, leg, diverter bearing and a third of the movements, alone and in pairs, so a later change to `Eff::derive` cannot drift silently.

### Redistribution precompute

- One pool of worker threads serves today's runs and every proposal's runs, so the engine and inputs load once per thread. Results are merged as before; their order already did not matter (`mergeSamples`).

### Load estimator

- `estimate_flows` cleared all of `via_router`'s tables at each new destination. The tables to a via link are built on `Eff::ff` and the static movement graph, which do not change during the estimate, so they are kept; only the destination tables are cleared, as before. The edit stays inside `estimate_flows`.

## Risks

- Stats refresh lags a fraction of a second on a pause during a replay (above).
- The `sim.rs` edit changes `SIM_FINGERPRINT`, so stored results name another simulator until regenerated.

## Citations

No new equations or parameters.
