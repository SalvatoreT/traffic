## Why

An external performance audit found four places where work is repeated for nothing. Every edit in the app rebuilds and steps the baseline run again, although it does not depend on the scenario. Each call to the package access check derives a full effective network and rebuilds a predecessor list. The redistribution precompute starts new worker threads for every proposal. The load estimator throws away its tables to the via links at every destination. Every speedup here must leave each result bit-identical, natively and in WASM.

## What Changes

- Live worker: the baseline run of a period, demand scale and seed is kept across edits, resets and "Run again". It is stepped only past the furthest time it has reached, and its stats are kept for each whole second up to 10 simulated minutes; a restart replays them. A baseline that went past that point is rebuilt on the next restart, as before. While the baseline is replayed, stats messages fall on whole seconds.
- WASM: simulations of the same network, demand and settings share the loaded-cost probe (`LoadedCosts`), so a reset or a second run skips it. `reset` rebuilds with the shared probe.
- Access check: `check_access_for` uses a movement graph built once per study (movements into each link, gate links) and one movement mask per call, instead of `Eff::derive`, a clone of the effective network and a fresh predecessor list for each period. It reads ban sets written out as turn bans and ignores Slow Streets, which only lower speed limits.
- Redistribution precompute: one worker pool for the whole run.
- Load estimator: the via tables survive the switch to the next destination.

## Capabilities

### Modified Capabilities

- `simulator-ui`: stats timing while a kept baseline is replayed.

## Impact

- Code: `src/sim/worker.ts`, `crates/sim/src/wasm.rs`, `crates/sim/src/explore/mod.rs`, `crates/sim/src/sim.rs` (`estimate_flows` only), `tools/precompute-redistribution.ts`.
- Results: unchanged. The `sim.rs` edit changes the simulator fingerprint, so stored results name a different simulator until they are next regenerated.
