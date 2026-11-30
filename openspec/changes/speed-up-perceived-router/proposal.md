## Why

An external audit profiled the simulator and found that each driver's perceived-cost route search took about half of the step time: departures (`try_spawns`) and en-route reroute checks (`consider_reroute`) both run it. Proposal searches, assessments and calibration runs repeat that cost many times. Any speedup has to leave results unchanged, natively and in WebAssembly, so that stored results, calibration records and native/WASM parity all still hold.

## What Changes

- Keep each link's search label in one generation-stamped array, so a search no longer clears three per-link arrays before it starts. The noise check and the noise key move out of the arc loop.
- When `consider_reroute` weighs an alternative, reuse the perceived cost the search already returned in place of costing the route a second time.
- Skip the reroute search when the remaining route is the only way to the destination (one open exit per link up to the last).
- In `try_via_move` and `try_bypass`, reuse the tail of the search from the origin node in place of a second search from its first link.
- Pure refactor: no requirement changes, so the change has no spec delta. An audit item that would prune dead ends with a cached cost-to-go table was measured and dropped (see `design.md`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Seeded results are byte-identical before and after.

## Impact

Rust simulation core only: `crates/sim/src/route.rs`, the reroute and assumed-movement routing in `crates/sim/src/sim.rs`, `crates/sim/src/sim/curb.rs` and `crates/sim/src/sim/via_bypass.rs`. No data, UI or public interface changes.
