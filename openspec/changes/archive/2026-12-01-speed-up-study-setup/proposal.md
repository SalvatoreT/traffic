## Why

An external performance audit found that building a loaded simulation repeats work that does not depend on the scenario. Each construction with initial loading runs a baseline probe (prepare, place, settle) before it places and settles its own traffic. The audit put `Simulation::from_parts` at 2,316 ms and the setup of an `explore::run` with warm loaded costs at 1,471 ms on an M3 Pro. On this change's 4-core Linux container the figures are 3,214 ms and 2,034 ms.

Three parts of that work repeat for no reason:

- Only the first run to fill a study's loaded-cost cell received the probe's sidewalk routes. Every later explore run (4,037 in a full search) recomputed its sidewalk Dijkstras, about 240 ms each.
- Every run recomputed the free-flow curb blocks of the flows, about 130 ms, though they do not depend on interventions.
- `Simulation::reset` and every WASM construction started a new probe. The app builds a scenario and a baseline from the same inputs and resets both on every restart, so it ran the same probe three or four times. The precompute tools also build many runs per period and seed.

## What changes

- The loaded-cost cell also holds the probe's walking routes and the flows' curb blocks, and every run built from the cell reads them.
- A simulation keeps its loaded-cost cell, and `reset` builds with it.
- New `SharedStudy`: it keeps the parsed network and demand and one loaded-cost cell per probe setting. The WASM constructor builds through a per-instance `SharedStudy`, so the scenario, baseline, restarted and traced runs of a page or tool share one probe per period and seed.
- Build flags (`codegen-units = 1`, Binaryen `wasm-opt -O3`): measured and not adopted. `design.md` gives the numbers.

## Impact

- `crates/sim/src/sim.rs` (construction only), `sim/initial.rs`, `sim/ped.rs`, the new `sim/shared.rs`, `wasm.rs`, `explore/mod.rs`.
- No requirement changes and no results change: every output is identical bit for bit, natively and in WASM. The change has no spec delta.
- The WASM module keeps the last network and demand strings, their parsed form and up to four probe results in memory for the life of the instance.
