## 1. Simulator

- [x] 1.1 F1: `Eff::link_filtered`, `Simulation::live_curbs`, applied to trips, initial load and estimator; update `local_trips` test
- [x] 1.2 F4: proportional reverse hump position in `Eff::derive`
- [x] 1.3 F7: `wander::analyze` starts at the first driven link

## 2. Explore

- [x] 2.1 F2: stranded-block check in `check_access_for`, baseline blocks per period
- [x] 2.2 F4: `decode.rs` stores hump positions in simulation meters
- [x] 2.3 F8: `same_intervention` normalizes leg directions
- [x] 2.4 F9: `Figures::of` applies publication rounding; `REPORT_METHOD` `paired-t-4`
- [x] 2.5 Run the access check on the published proposals

## 3. UI and tools

- [x] 3.1 F3: `itemLabel` in the redistribution precompute
- [x] 3.2 F4: hump position conversion in `hash.ts`, `selection.ts`, `blocked.ts`
- [x] 3.3 F5: `epoch` on `frame`, dropped in `client.ts`
- [x] 3.4 F6: `REPORT_METHOD` in `redistribution.ts`
- [x] 3.5 F8: leg directions in `throughroutes.ts`

## 4. Verify

- [x] 4.1 `cargo test --workspace`, `npx vitest run`, `npx tsc --noEmit`
- [x] 4.2 `npx openspec validate fix-interventions-audit --strict --no-interactive`
