## 1. Shared baseline cell (D1, D2)

- [x] 1.1 `LoadedCosts` holds the probe's walking routes and the flows' curb blocks; `probe_config` names the probe's settings
- [x] 1.2 `PedWorld` reads shared routes before its own; `prepare` copies shared curb blocks
- [x] 1.3 `explore::run` passes its cell by `Arc`

## 2. Reuse across constructions (D3, D4)

- [x] 2.1 `Simulation` keeps its cell; `reset` builds with it
- [x] 2.2 `SharedStudy` (`sim/shared.rs`); the WASM constructor builds through it
- [x] 2.3 Test `shared_study_and_reset_reproduce_independent_runs`

## 3. Build flags (D6)

- [x] 3.1 Measure `codegen-units = 1` and `wasm-opt -O3`, natively and in WASM; not adopted

## 4. Verification

- [x] 4.1 `parity` PM and AM byte-identical to the starting commit; `check:wasm` passes
- [x] 4.2 `calibrate` PM 60 min seed 1 identical apart from timing and fingerprint
- [x] 4.3 Reduced `explore` search identical apart from timing and fingerprint
- [x] 4.4 `cargo test --workspace` and `npx vitest run`
