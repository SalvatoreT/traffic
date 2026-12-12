# Tasks

## 1. Selection

- [x] 1.1 Split `keep_pool` into `filter_pool` (no folding) with a `Rank` per objective; pick each objective's winner from its own filtered pool, then group variants with `similar::dedupe_around`, winners fixed; return every fold.
- [x] 1.2 Run the removal-for-rise trade check first in `similar`, through the shared `rise_noise`.
- [x] 1.3 Add `outscores` (strictly higher score, lower penalty) to the simpler-package check, the consistent listing and the stability rule in score-ranked pools.
- [x] 1.4 Add `rise_lower` retention to stability, dominance and both size checks; settle equal costs by the smaller `peak_rise` in dominance and `objective_winner`.

## 2. Reporting

- [x] 2.1 Finalists table: all-traffic penalty block or "none past its band", plus the largest raw rise with its interval; check mode likewise.
- [x] 2.2 Variants carry `largestRiseVehPerHour` and `residentsDetour.secondsPerTrip`; show them on the card and the text pages.
- [x] 2.3 Bump `REPORT_METHOD` to `paired-t-5` in Rust and TypeScript; update objective rule texts, `data/proposals/README.md` and `docs/data-files.md`.

## 3. Tests

- [x] 3.1 `crates/sim/tests/objectives.rs`: same-place, one-change and same-picture pairs; two winners that are near-duplicates; the six size cases with and without `forced`; dominated, tied and within-noise cases; the churn guard; equal costs and the Martin retention case.
- [x] 3.2 `crates/sim/tests/explore.rs`: the two-block harm case on seeds 1001-1010, every increase inside its band, the penalty cell, the finalists table header, and variant JSON.
- [x] 3.3 `cargo test --locked -p traffic-sim`, Vitest and the typecheck.
