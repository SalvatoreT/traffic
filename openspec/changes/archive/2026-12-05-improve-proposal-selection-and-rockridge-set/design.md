# Design

## Context

See `proposal.md` for motivation. Under the Round 56 calibrated network (`cd22055649274c65`), demand (`83b9ed27ae867ad3`), and simulator (`3142ff3a8f8d129d7e2735334196b44f`), candidate discovery on seeds `1-3` followed by frozen-shortlist confirmation on seeds `101-110` and `401-410` `[WebTAG-M3.1; TfL-TMG4; NIST-Handbook]` identified packages that improve on published `p1`, `p2`, `p3`, and `p5`. None of the changes here touch `crates/sim/src` outside `explore/` and `bin/`, so `SIM_FINGERPRINT` (`crates/sim/fingerprint.rs`) and `REPORT_METHOD` (`paired-t-4`) do not change.

## Goals / Non-Goals

**Goals:**
- Prevent `similar::similar` from folding away a lower-displacement finalist when another finalist removes more through cars at the cost of a larger single-block all-car rise past the rise noise.
- Collapse `top-2` through `top-N` ban sets when adopting known seeds, warm-start packages, and `explore --check` links so 6-change packages containing `top-5` survive `--depth 6`.
- Forward distinct-place top-scoring main-beam packages to full-hour recheck in `report::explore` without altering `bench::finalists` on recorded benchmark cases.
- Publish an updated Rockridge proposal set confirmed on previously uninspected seeds `501-510`, together with regenerated redistribution, stored results, LLM pages, and preview cards.

**Non-Goals:**
- Changing simulator car-following, lane-change, junction, or route-choice models `[Treiber2000; Kesting2010; Wardrop1952]`.
- Changing `Params::new` default `--candidates 40` or `bench::production_beam`, which are frozen as the baseline comparator in `search_bench`.
- Changing `REPORT_METHOD` (`paired-t-4`) or any UI component.

## Decisions

### D1: Picture similarity checks single-block all-car rise trade-offs (`similar.rs`)

`similar::similar` returns `Why::Picture(d)` when `picture_distance(&a.block_change, &b.block_change) <= PICTURE_DISTANCE_MAX` (`0.10`, an ASSUMPTION). Because `block_change` records only side-street through-car changes whereas proposal cards and the search score evaluate all-car block increases (`Figures::of(f).rise`), two packages that remove most cut-through traffic along the same corridors have `d <= 0.10` even when one traps local trips onto a single block (`+196` all cars/h) and the other spreads local circulation (`+83` all cars/h) `[WWC-LTN-Guide]`. When `keeps` then prefers the higher through-car reduction, `keep_pool` discards the higher-score package before `objective_winner` runs for `most-removed` or `no-turn-bans`.

We gate `Why::Picture` with a helper `trades_removal_for_rise(a, b)` using the exact `Figures` and rise-noise definition of `report::displaces_figures` (`sqrt(ha^2 + hb^2)` from paired 95% Student-t half-widths `[NIST-Handbook]` when both rises have intervals, else `NOISE_FLOOR_VEH_H = 10.0` cars/h, an ASSUMPTION): if `a.reduction_pct > b.reduction_pct && a.rise - b.rise > noise` (or the symmetric case), `Why::Picture` does not fold them. `Why::Places` and `Why::OneChange` are unchanged. In `keep_pool`, the `prior`-stability check also respects `(!detour || !detour_lower(a, b))` alongside `dominated`, `simpler`, and `consistent`, so a previously published package cannot suppress a candidate with resolvably lower resident detour inside the `least-detour` pool.

Alternatives considered:
- Compute `picture_distance` on all-car link flows instead of `block_change`: rejected because `Final` stores per-block means only for through cars (`block_change`) and per-period worst blocks (`by_period`), and changing `picture_distance` itself would alter near-duplicate folding even when two packages have the same worst-block rise.
- Run `objective_winner` before `keep_pool`: rejected because `keep_pool` enforces `reduces`, `prior` stability, domination, and Pareto-size consistency, which objective winners must still satisfy (`openspec/specs/proposals/spec.md`, "The no-ban package that removes the most is also in the list").

### D2: Collapse `top-k` ban sets from the generated candidate pool (`bansets.rs`, `report.rs`, `check.rs`)

`bin/explore.rs` calls `seeds::prepare_with` before running the baseline, when only structural ban sets from `bansets::generate_capped` exist and `top-2` through `top-N` (which rank single turn bans by `base.hot`) do not yet exist. Once `cands::generate_search` has run inside `report::explore` and `check::check_links`, `cands` holds every candidate `ban_set` including `top-2` through `top-N`.

We add `bansets::collapse_with_cands(cands: &[Cand], ivs: Vec<Intervention>) -> Vec<Intervention>`, which extracts all `ban_set` candidates from `cands` as temporary `Set` entries and runs `bansets::collapse` (largest set first). Calling it on `p.warm_start` and `p.known` inside `report::explore` (before `adopt_packages`, keeping `adopt_packages`'s own raw-slice contract intact) and inside `check_links` collapses `top-k` sets in known seeds, warm-start packages, and `--check` arguments before `pkg.len() > p.depth` runs, with zero extra baseline runs.

Alternatives considered:
- Run `run_baseline` inside `bin/explore.rs` before `seeds::prepare_with`: rejected because `explore()` already owns baseline execution and logging per profile, and duplicating or hoisting it would run the baseline even when profile validation fails.

### D3: Distinct-place supplement for the main finalist pool (`report.rs`)

`report::explore` already calls `pick_finalists_for(&ctx, &state.evals, (p.finalists / 3).max(3), &lim)` for every non-main objective with a beam, deduplicating by `places_of`. Applying the same `pick_finalists_for` call to `BeamLimit::main(p)` after `pick_finalists` guarantees that distinct-place top-scoring packages from the main beam are forwarded to full-hour recheck even when `pick_finalists_capped` spends slots on same-place diverter or leg variants. `pick_finalists` and `bench::finalists` remain untouched so `search_bench evidence` and `search_bench analyze` replays on the four benchmark objectives stay identical.

Alternatives considered:
- Enforce `distinct_places` directly inside `pick_finalists_capped`: rejected because `search_bench` checks `bench::finalists` against the frozen 2026-11-17 audit projection.

### D4: Rockridge search settings and fresh confirmation seeds `501-510`

During exploratory analysis we inspected confirmation seeds `101-110` (published in Round 56) and `401-410` (used once to verify our frozen 9-package shortlist; `201-210` and `301-310` were used by earlier audits and `search_bench`). Reusing any of those seed ranges after reading their outcomes would violate `Confirmation is distinguishable from selection` `[WebTAG-M3.1; TfL-TMG4]`. The published rerun therefore uses `--seeds 1-3 --confirm-seeds 501-510`, which have never been simulated.

We pass `--candidates 120` (covering all 98 Rockridge locations, `451` candidates under `--ban-sets --max-turn-bans 5`) so quiet receiving blocks such as 60th Street between Claremont/Hillegass and Colby are available to both the beams and `repair` moves, and we seed the discovery-selected packages into `data/proposals/rockridge.seeds.json` (`cap: 45`) alongside the existing Round 56 seeds so both compete on equal terms.

Alternatives considered:
- Keep `--candidates 40` and rely on `--bypass-locations`: rejected because `--bypass-locations` only adds `modal_filter` and `node_filter` closures (`bypass.rs`), not one-way conversions such as westbound 60th Street (`ow,9q9p61b6t3,260`), whereas `--candidates 120` uses the standard generator across all 98 locations in ~35 to 50 minutes on 12 cores.
- Reuse `--confirm-seeds 101-110` or `401-410`: rejected because both seed sets were already read during comparison.

### Confirmation outcome (`501-510`)

Across the 10 unused confirmation seeds `501-510` and three periods (`pm_peak`, `am_peak`, `midday`; baseline `507` through cars/h, wall time `5083 s` on 12 jobs), `explore` published six options (`data/proposals/rockridge.md`):
- `p1` (`most-removed-no-turn-bans`, hand seed, 6 filters): `-77%` (`507` to `119` through cars/h, 95% CI `-402` to `-375`), resident detour `+16.2 s/request` (95% CI `+14.5` to `+17.9 s`), PM worst all-traffic block `60th Street` east of `Colby` (`+204` all cars/h).
- `p2` (`most-removed`, `no-turn-bans`, found by search, 6 changes including westbound `60th Street` east of `Colby`): `-73%` (`507` to `137` through cars/h, 95% CI `-383` to `-357`), resident detour `+19.1 s/request` (95% CI `+17.5` to `+20.7 s`), PM worst all-traffic block `61st Street` between `Hillegass` and `Colby` (`+75` all cars/h).
- `p3` (found by search, 5 changes including `top-4` left-turn bans): `-57%` (`507` to `220` through cars/h, 95% CI `-302` to `-273`), resident detour `+10.6 s/request`, PM worst all-traffic block `Dana Street` between `63rd` and `North` (`+55` all cars/h).
- `p4` (`no-closures`, found by search, 6 changes with 5 turn bans): `-47%` (`507` to `268` through cars/h, 95% CI `-250` to `-229`), resident detour `+9.2 s/request`, PM worst all-traffic block `57th Street` between `Vicente` and `Telegraph` (`+64` all cars/h).
- `p5` (`least-detour`, hand seed, 6 changes): `-47%` (`507` to `268` through cars/h, 95% CI `-249` to `-229`; unresolved from `p4` on through cars, `+0.0` points, 95% CI `-2.3` to `2.3`), resident detour `+3.2 s/request` (95% CI `+2.1` to `+4.3 s`), PM worst all-traffic block `Martin Street` (`+90` all cars/h).
- `p6` (`fewest-changes`, prior seed, 2 changes): `-37%` (`507` to `317` through cars/h, 95% CI `-201` to `-179`), resident detour `+3.5 s/request` (95% CI `+2.4` to `+4.5 s`), PM worst all-traffic block `North Street` (`+68` all cars/h).

## Risks / Trade-offs

- [More distinct-place finalists increase recheck simulations by up to 5 packages x 9 runs] -> Bounded at `max(finalists / 3, 3)` (4 to 5 packages, ~75 seconds on 12 cores).
- [`--candidates 120` widens depth-1 single screening from ~245 to ~450 candidates] -> Depth 1 is 20-minute single-seed screening (~205 extra short runs, ~2 minutes on 12 cores); beam width (`5`) and expansion (`12`) keep deeper levels bounded.
- [Untagged middle options may be dropped on confirmation seeds `501-510` by `displace_listed` when `C2b`'s worst-block rise (`~80` cars/h) is lower than a 5-change option's rise] -> Goal winners are protected, and `displace_listed` working as designed avoids listing dominated high-rise middle options.
