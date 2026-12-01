## 1. Reference

- [x] 1.1 Record parity outputs (`pm_peak 3600 1`, `am_peak 1800 2`), the calibration report (`pm_peak`, 60 min, seed 1) and five intervention runs on the starting commit.
- [x] 1.2 Profile a release build to confirm where the perceived search spends time on this host.

## 2. Speedups

- [x] 2.1 Generation-stamped labels in `route::Perceived`; noise check and key hoisted out of the arc loop.
- [x] 2.2 Pass the search's perceived cost into `accept_switch`.
- [x] 2.3 Skip the reroute search when the remaining route is forced.
- [x] 2.4 Reuse the first search's tail in `try_via_move` and `try_bypass`.
- [x] 2.5 Measure dead-end pruning with cached goal tables; dropped (under 1% possible gain).

## 3. Check

- [x] 3.1 Byte-compare parity, calibration and intervention outputs after each speedup.
- [x] 3.2 `npm run wasm` and `npm run check:wasm`.
- [x] 3.3 `cargo test --workspace` and `npx vitest run`.
- [x] 3.4 Record best-of-three wall times before and after.
