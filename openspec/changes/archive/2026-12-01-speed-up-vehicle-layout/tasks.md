## 1. Reference

- [x] 1.1 Record parity outputs (`pm_peak 3600 1`, `am_peak 1800 2`, `midday 1800 3`) and the calibration report (`pm_peak`, 60 min, seed 1) on the starting commit.
- [x] 1.2 Profile the step phases of a release build and time plain, traced and parity runs.

## 2. Speedups

- [x] 2.1 Dense trace index: `by_req_uid` and `by_init_uid` in place of `Trace::by_uid`.
- [x] 2.2 Active-link and active-node bitsets for the occupied-link scan and `update_transit`.
- [x] 2.3 Hot/cold split of `Veh` (two cache lines hot), keeping vector buffers on slot reuse.
- [x] 2.4 Bin-major rolling bins.
- [x] 2.5 Precomputed segment heading, sine and cosine for `Topo::link_point`.

## 3. Check

- [x] 3.1 Byte-compare parity and calibration outputs after each speedup; compare baseline and intervention runs with `compare_runs`.
- [x] 3.2 `npm run wasm` and `npm run check:wasm`.
- [x] 3.3 `cargo test --workspace` and `npx vitest run`.
- [x] 3.4 Record best-of-three wall times before and after.
