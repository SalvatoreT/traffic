## 1. Reference

- [x] 1.1 Record both demand views (`--out-root`) on the starting commit; the stale membership files are moved aside so both builds use static membership.
- [x] 1.2 Record `membership-loop.ts --dry-run` (default and reduced settings) and a reduced loop run (`--periods pm_peak --seeds 1-2 --iterations 2 --jobs 2`).
- [x] 1.3 Record `calibrate --seeds 1,2` (`pm_peak`, 60 min).

## 2. Speedups

- [x] 2.1 Typed-array `MinHeap` with `take()`; stamped visited set in the route walks.
- [x] 2.2 Per-flow index of explicit-membership constraints in `membership()`.
- [x] 2.3 Early return of the anchoring static fit.
- [x] 2.4 One worker thread per period in `build-demand.ts`.
- [x] 2.5 Both views built side by side from pass 1; `fingerprint` and `pedestrian_routes` built once and run from `target/release`.
- [x] 2.6 Disk cache of the anchoring static fit in the loop.
- [x] 2.7 Examined and dropped: `midday` skip, `reload` short-circuit at `alpha` 0, in-process `calibrate --seeds` (design.md).

## 3. Check

- [x] 3.1 Byte-compare both views after the speedups.
- [x] 3.2 Byte-compare the reduced loop run (demand, reports, stations, membership files, pools) and both views built on the loop's membership files. The reference loop hit a two-hour limit during its last build (training view); every file it wrote matches, apart from the loop folder's own path inside the files. Both views built standalone on the loop's membership files match between the two commits, and the new training build matches the loop's last one.
- [x] 3.3 `npx vitest run` and `npx tsc --noEmit`; no Rust changed, so no `cargo test` or `check:wasm` run is needed.
- [x] 3.4 Record wall times before and after (4-core cloud container). Standalone build on simulated membership: shipped 1438 s → 443 s, training 1744 s → 422 s. Reduced loop (`pm_peak`, 2 seeds, 2 passes): more than 7200 s, killed before its last build → 1762 s.
