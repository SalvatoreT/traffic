# Proposal

## Why

Exploring the calibrated Round 56 Rockridge network found 6-change and 5-change packages that cut more through traffic with smaller single-block traffic increases and shorter resident detours than the published proposals across discovery seeds (`1-3`) and two independent 10-seed confirmation sets (`101-110` and `401-410`). Four blind spots in `explore` prevented the automated search and option selector from finding or keeping them: a 40-location candidate cutoff that skipped quiet receiving blocks such as 60th Street east of Colby, through-car-only picture deduplication that folded lower-displacement winners into higher-rise packages before objective selection, main-beam finalist selection without same-place deduplication, and seed reloading that failed to collapse `top-k` turn-ban sets before checking package depth.

## What Changes

- Keep two packages separate under `similar::similar`'s picture-distance check when one cuts more through cars while the other has a smaller largest all-car rise on one block by more than the rise noise (`displaces` noise rule), so `keep_pool` cannot fold a low-displacement `most-removed` or `no-turn-bans` winner into a higher-rise `most-removed-no-turn-bans` package.
- Collapse `top-2` through `top-N` turn-ban sets against the generated candidate pool inside `adopt_packages` and `explore --check`, so known seeds, warm-start packages, and checked links that hold a `top-k` ban set count it as 1 intervention instead of `k` single bans.
- Add `pick_finalists_for` on the main objective inside `report::explore` (leaving `pick_finalists` and `bench::finalists` untouched for recorded `search_bench` replays) so distinct-place high-score packages reach the full-hour recheck even when same-place variants crowd `pick_finalists_capped`.
- Seed the discovery-selected Rockridge packages into `data/proposals/rockridge.seeds.json`, rerun `explore` with `--candidates 120` (all study-area locations) and unused confirmation seeds `501-510`, regenerate redistribution, precomputed results, LLM text pages, and link-preview cards, and publish the updated `/data` files to R2. On confirmation seeds `501-510` (baseline `507` through cars/h), the published set (`p1`-`p6`) spans `-77%` (`p1`, `most-removed-no-turn-bans`), `-73%` (`p2`, `most-removed` and `no-turn-bans`, PM worst block `+75` all cars/h), `-57%` (`p3`, 5 changes with `top-4` bans), `-47%` (`p4`, `no-closures`, and `p5`, `least-detour` at `+3.2 s/request`), and `-37%` (`p6`, `fewest-changes`).
- Out of scope: simulator physics, routing, network import, demand calibration (simulator fingerprint stays `3142ff3a8f8d129d7e2735334196b44f`), UI layout changes, reporting-method version changes (`paired-t-4` is unchanged), and recorded `search_bench` case definitions.

## Capabilities

### New Capabilities

### Modified Capabilities
- `proposals`: picture-similarity deduplication preserves removal-versus-all-car-rise trade-offs; `top-k` ban sets collapse when adopting known/warm-start packages and checking links; main-beam finalist pooling includes distinct-place top-scoring packages.

## Impact

- Code: `crates/sim/src/explore/{bansets,check,report,similar}.rs`.
- Tests: `crates/sim/tests/{explore,objectives,ban_sets}.rs`.
- Data and docs: `data/proposals/rockridge.{md,seeds.json}`, `data/manifest.json`, `data/proposals/README.md`, and git-ignored `public/data/{rockridge.proposals.json,redistribution,results,llms,og}` uploaded to R2.
