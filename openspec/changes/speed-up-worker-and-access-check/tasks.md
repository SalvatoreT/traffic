## 1. Reference outputs

- [x] 1.1 Record `parity` output (pm_peak 3600 s seed 1, am_peak 1800 s seed 2) on the starting commit
- [x] 1.2 Record `check_access_for` results over the published proposals, their variants, 508 generated candidates, 600 random packages and malformed interventions, for all periods and each period
- [x] 1.3 Record the redistribution precompute of p1 and p6 and keep the old WASM build

## 2. Simulator

- [x] 2.1 Access check: `AccessGraph`, `Closures`, per-period base movement mask; skip Slow Street expansion; test against `Eff::derive`
- [x] 2.2 `estimate_flows` keeps the via tables across destinations
- [x] 2.3 WASM shares `LoadedCosts` and rebuilds `reset` with it

## 3. App and tools

- [x] 3.1 Worker keeps the baseline and its stats per period, demand scale and seed; stats wait for whole seconds while replaying
- [x] 3.2 Worker test against runs built and stepped from zero
- [x] 3.3 One worker pool for the redistribution precompute

## 4. Checks

- [x] 4.1 Outputs identical to 1.1 to 1.3; `npm run check:wasm`; old and new WASM builds agree on the worker's frames and stats
- [x] 4.2 `cargo test --workspace`, `npx vitest run`, `npx tsc --noEmit`
