## Context

Each step advances every vehicle with the improved IDM [Treiber2014] and the ballistic update [Treiber2015], then decides at each lane head whether it may enter the node. An external audit, profiled on an Apple M3 Pro, put `eval_heads` at 15.7% of step CPU, `compute_accels` at 12.6% and `update_vehicles` at 11.3%, with a one-hour run at 16.2 s. All three index `Simulation::vehs` by vehicle id in lane order, so consecutive reads land on unrelated slots. `Veh` held 61 fields in about 300 bytes. With Rust's default field order, the fields one pass reads were spread over all five cache lines of a slot.

The lead session required every change in this round to be a pure speedup: byte-identical results natively and in WebAssembly, with float operation order kept, ascending iteration kept wherever a scan becomes a bitset, and no hash-map order reaching output.

## Goals / Non-Goals

**Goals:** fewer cache lines per vehicle per step, no per-step work proportional to the network size, and cheaper traced runs and vehicle drawing, with byte-identical output.

**Non-Goals:** changing car following, junction logic, iteration order or any model parameter. Bugs noticed along the way are reported to the lead, not fixed here.

## Decisions

### Hot and cold vehicle state

`Veh` (`sim/veh.rs`) now holds what the per-step passes read for every vehicle, in two cache lines (`repr(C, align(64))`, 128 bytes, checked by a compile-time assertion):

- Line 1: position, speed, acceleration, driver parameters (`Drv`, 32 bytes), uid, link, the cyclist being passed, and the flags `frozen`, `kind`, `go`, `queued`, `lane`, `alive`, `in_transit`, `through`.
- Line 2: route and route index (`next()`), the trip's end position and link, last lane change time, distance driven, TTC leader, and the stop and wait timers.

Everything else moves to `VehCold` in `Simulation::cold`, indexed by the same id: trip bookkeeping (origin, destination, departure, trail, intent, ramps, switches), crossing state, select-link records, and the head-only fields `blocked_space`, `registered`, `replan`, `go_rec` and `ped_held`. `VehCold` is aligned to 64 bytes. Its first line is `xw_on`, the two crosswalk slots (2 x 32 bytes) that `xw_advance` checks for every vehicle each step when pedestrians are on; they do not fit in the hot part, and in their own line the check touches one cold line. The head-only fields follow. `alloc_veh` pushes both parts. Every place that built a whole `Veh` now builds the hot part and calls `VehCold::reset`, which keeps the buffers of `trail`, `sl_streets` and `sl_hits` when the new state leaves them empty (`try_spawns` already reused the route and trail buffers). Only field access moved, so every expression keeps its operands and order.

The audit asked for a hot part of at most 64 bytes. Position, speed, acceleration, the driver parameters and the route (`Vec`, 24 bytes, read by `next()` at every head) already take 76 bytes. Getting under 64 would mean caching the next link outside the route and keeping that copy in step with every route change, a larger change with its own risk of drift. Two lines keep the route where `next()` reads it. Reordering the fields alone (no split) took a one-hour run from 18.6 s to 18.0 s on this host; the split took it to 17.5 s.

### Active-link and active-node bitsets

`step_once` tested every lane of all 4,411 links each step to build the occupied-link list, and `update_transit` walked every node. Both now walk a `u64` bitset (`sim/bits.rs`) with `trailing_zeros`, lowest index first. A bit is set wherever a vehicle is pushed into a lane of the link (spawn, initial placement, emerging from a node, lane change, cyclist and test placement) or into a node's transit list. The scan clears a bit when it finds the link or node empty, so the set is a superset of the occupied ones and the scan still tests the same condition on each candidate, in the same ascending order. A link whose only vehicles are in a cyclist lane keeps its bit when cyclists are off, so the bit stays correct if they are turned on. `update_transit` reads the bitset afresh after each node: a vehicle pushed into a higher-numbered node during the pass is processed in the same pass, as the full loop did, and one pushed into a lower node waits for the next step, as before.

### Bin-major rolling bins

The rolling bins (`bin_flow`, `bin_ct`, `bin_vt`, `bin_vs`) were indexed `link * NBINS + bin`. They are now `bin * n_links + link`: the per-step writes of `account_motion` and `record_link_exit` all go to the current bin's row, links in ascending order land on adjacent cells, and the bin change clears one contiguous row per array. `link_stats` still sums each link's bins in ascending bin order.

### Dense trace index

`Trace::by_uid` was a `HashMap` hit on every link exit of a traced run (about 838,000 events in a PM hour). Requested trips take uids from 0 and initial placements from `INITIAL_UID_BASE` (2^31), so one vector indexed by uid would need 8.6 GB. Two vectors, `by_req_uid[uid]` and `by_init_uid[uid - INITIAL_UID_BASE]`, hold the request index or `u32::MAX`; each grows to the largest uid traced. Lookups for uids with no request (cyclists, pedestrians) return none, as the map did.

### Precomputed segment headings

`Topo::link_point` computed `atan2`, `sin` and `cos` of the segment it lands on for every point. `vehicles()` calls it once per vehicle per frame, and `build_movements` uses it for node path lengths. `LinkGeo::seg_h` now stores each segment's heading with its sine and cosine, computed once with the same `libm` calls on the same operands. The position still uses the `/ seg` division and the same multiply-add order, so native and WASM keep their agreement.

## Measurements

After merging the lead branch at `8e1d47a` (crosswalk tail clearance, worker and access-check speedups), parity, calibration, `compare_runs` and `check:wasm` outputs match references recorded on `8e1d47a`, and the `parity` binary takes 44.9 s against 48.2 s on `8e1d47a` (best of three, alternating runs). The table below is the series on the starting commit.


Release builds in a 4-core Linux cloud container (Xeon, 2.1 GHz), best of three sequential runs with nothing else running. "Plain" and "traced" time the 3,600 simulated seconds of a PM-peak run (seed 1) after setup, with tracing off and on; "parity" is the release `parity` binary (`pm_peak 3600 1`), which runs both.

| Build | Plain | Traced | Parity |
| --- | --- | --- | --- |
| Starting commit `5d31f00` | 19.2 s | 19.7 s | 45.9 s |
| Dense trace index | 19.5 s | 19.1 s | |
| + active bitsets | 18.6 s | 18.8 s | |
| + hot/cold split | 17.5 s | 18.3 s | |
| + bin-major bins | 17.1 s | 17.3 s | |
| + segment headings | 17.2 s | 17.2 s | 43.2 s |

Run-to-run noise is about 0.4 s on the plain and traced runs and 1.5 s on the parity binary. Altogether the plain run is 11% faster, the traced run 13% and the parity binary 6%. `vehicles()` on the final state of the plain run (about 3,600 vehicles) went from 290 µs to about 100 µs a call.

A phase profile of the plain run before the change (wall time per phase over all steps of the run, setup included: 15,360 steps, 1.30 ms a step) put `eval_heads` at 26%, `try_spawns` at 18%, `compute_accels` at 17%, `update_vehicles` at 15%, epoch updates at 10%, lane changes at 6%, the occupied-link scan at 3% and `update_transit` at 2.5%. The same profile after the change puts `eval_heads` at 4.8 s (from 5.2 s), `compute_accels` at 3.2 s (from 3.4 s), `update_vehicles` at 2.7 s (from 2.9 s) and the occupied-link scan at 0.19 s (from 0.59 s); `update_transit` stays at 0.5 s, most of it the crossing logic itself. On this host the three vehicle passes gain about 7%: the vehicle array (about 1.1 MB) fit in the 2 MB L2 cache before the split, so most of the saving is in L1 misses. The audit's per-phase shares do not match this host (it reports 12.6%, 11.3% and 15.7% of step CPU on an M3 Pro), and `try_spawns` (18% here) is outside this change.

Parity output (`pm_peak 3600 1`, `am_peak 1800 2`, `midday 1800 3`, including the trace hashes), the calibration report (`pm_peak`, 60 min, seed 1; timing line aside) and six `compare_runs` runs (baseline and two intervention sets, seeds 1 and 2, 1,800 s; fingerprint and wall time aside) are byte-identical to the starting commit after each step, and `check:wasm` passes.

## Risks / Trade-offs

- [A new place that pushes a vehicle into a lane or a node's transit list without setting its bit would hide that vehicle from the step] → pushes go through few sites, each now followed by `set_bit`; the parity and calibration runs exercise all of them except the test-only ones.
- [Code that adds a per-step read of a cold field adds a cache line per vehicle] → the field lists in `sim/veh.rs` say which side each field is on; moving a field between the parts is a one-line change.
- [`VehCold::reset` keeps old buffers only when the new state leaves the vector empty] → every construction site that passes a vector passes a fresh one, as before.
