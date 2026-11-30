## Why

An external audit profiled one simulated hour and put car following (`compute_accels`), movement (`update_vehicles`) and head-of-lane evaluation (`eval_heads`) at about 40% of step CPU. All three read vehicle state that sat in one 300-byte struct spread over five cache lines. The audit also flagged per-step scans of every link and node, a hash map hit on every link exit of a traced run, and trigonometry that `link_point` repeats for each vehicle drawn. Proposal searches, assessments and calibration repeat these runs many times. Any speedup has to leave results unchanged, natively and in WebAssembly, so stored results, calibration records and native/WASM parity all still hold.

## What Changes

- Split `Veh` into a hot part of two aligned cache lines (what the per-step passes read for every vehicle) and a cold part in a parallel vector. A reused slot keeps its vector buffers.
- Find occupied links and nodes with vehicles crossing them from superset bitsets, walked in ascending order, in place of a scan over every link and node.
- Store the rolling link bins bin-major, so each step's writes go to one contiguous row.
- Index trace requests by uid in two dense vectors (requested trips, initial placements) in place of a hash map.
- Precompute each link segment's heading, sine and cosine for `Topo::link_point`.
- Pure refactor: no requirement changes, so the change has no spec delta.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Seeded results are byte-identical before and after.

## Impact

Rust simulation core only: `crates/sim/src/sim.rs`, the new `crates/sim/src/sim/veh.rs` and `crates/sim/src/sim/bits.rs`, the vehicle field accesses in `crates/sim/src/sim/*.rs`, and `crates/sim/src/topo.rs`. No data, UI or public interface changes. The simulator fingerprint changes, as it does for any source change.
