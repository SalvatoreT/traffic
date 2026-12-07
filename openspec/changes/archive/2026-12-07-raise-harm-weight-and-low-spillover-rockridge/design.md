# Design: Raise harm weight to 0.5 and publish low-spillover Rockridge proposals

## Context

Under the default `harm_weight = 0.1` in `crates/sim/src/explore/mod.rs`, each `1 veh/h` of worst-block all-traffic increase past the block's noise band cost only `0.1` percentage points of neighborhood cut-through reduction. On the calibrated Round 56 Rockridge network (`cd22055649274c65` / `83b9ed27ae867ad3`, simulator `3142ff3a8f8d129d7e2735334196b44f`), that light weight rewarded closing most Claremont exits simultaneously (funneling local traffic onto `60th`, `61st`, or `57th`) and filtering Colby south of `North St` (creating a `North`/`Dana` bypass).

Discovery sweeps (132 candidate packages across 7 clean design families plus a `--harm-weight 1.0 --supplement all` search on seeds `1-3`) followed by a frozen 15-package confirmation run on unused seeds `601-610` showed a clear structural knee around `-52%` to `-55%` cut-through: keeping the southern Claremont connections open as Slow Streets while blocking northern cut-through (`63rd & Dana`, `62nd & Colby`, `63rd & Hillegass`, `62nd east`) cuts over half of through traffic while holding the worst all-car block increase to `+34`-`+41` cars/h (ranking penalty `24`-`25`), and zero-closure Slow Street packages cut `27%`-`33%` with ranking penalty `5`-`7`.

## Goals / Non-Goals

- Goals:
  - Weigh single-block spillover at `0.5` percentage points of cut-through reduction per veh/h (`harm_weight = 0.5`) in `explore` across all study areas without any Rockridge-specific code.
  - Ensure `keep_pool`'s Pareto-consistent listing step never discards a larger, lower-spillover package in favor of a smaller, much higher-spillover package.
  - Preserve `SIM_FINGERPRINT` (`3142ff3a8f8d129d7e2735334196b44f`), `REPORT_METHOD` (`paired-t-4`), and recorded `search_bench` case parameters (`harmWeight: 0.1` in `data/search-benchmark/*.json`).
  - Confirm and publish the updated Rockridge set on fresh unused confirmation seeds `701-710`, with all downstream files (`redistribution`, `results`, `llms`, `og`) regenerated and pushed to R2.
- Non-Goals:
  - Adding a new objective type or changing the simulator physics, network, demand, or Worker runtime.
  - Editing the UI copy or layout (neither `src/` nor `tools/lib/llms-docs.ts` hardcodes `0.1` or "light penalty").

## Decisions

### Decision 1: Set default `harm_weight` to `0.5` (ASSUMPTION)

`Params::new` sets `harm_weight: 0.5` (0.5 percentage points of cut-through reduction per `1 veh/h` of worst-block all-traffic rise past its noise band, an uncalibrated assumption agreed with the project lead on 2026-12-06).

Rationale:
- On confirmed seeds `601-610`, `harm_weight = 0.5` cleanly ranks `R1` (`+39.5`) and `Q8` (`+39.0`) ahead of high-spillover `p2` (`+33.3`, `+90` on 61st) and `p3` (`+31.8`, `+56` on 60th), ranks zero-closure Slow Street packages `Q22` (`+29.3`) and `Z1` (`+28.3`) ahead of `p4` (`+23.1`, `+63` local surge on 57th), and ranks 2-change `M1` (`+15.7`, penalty `27`) ahead of `p6` (`+3.3`, penalty `64` on North St).
- Because `Objective::MostRemovedNoTurnBans` ranks solely by cut-through removed without the harm penalty, readers who want the largest raw reduction (`>70%`) regardless of worst-block rise still see that option in the published list.
- Recorded benchmark cases in `data/search-benchmark/*.json` pin `"harmWeight": 0.1` explicitly and `Case::params` applies `self.search.harm_weight`, so the search benchmark stays unchanged.

Alternatives considered:
- Keep `harm_weight = 0.1` and add a separate `least-spillover` objective: rejected by the project lead because `no-closures`, `fewest-changes`, and `most-removed` would still pick high-spillover options (`p2`, `p4`, `p6`).
- Raise `harm_weight` to `1.0`: overly penalizes moderate `+30`-`+40` increases that remove over half of neighborhood cut-through, pushing the beam toward patchwork 1-block one-ways and speed humps (observed in the `hw10` discovery run).

### Decision 2: Exempt clearly lower-spillover packages in Pareto-consistent listing (`report.rs`)

In `keep_pool` (`crates/sim/src/explore/report.rs`), the `simpler` filter directly above the `consistent` filter already protects a larger package whose harm is more than `NOISE_FLOOR_VEH_H` (`10.0` veh/h) lower than a smaller package's (`a.harm >= b.harm - NOISE_FLOOR_VEH_H`). The `consistent` filter omitted that check, so a smaller high-spillover finalist (for example, 5-change `p3` with penalty `46`, or 2-change `p6` with penalty `64`) dropped a larger, lower-spillover, higher-scoring finalist (such as 6-change `R1` with penalty `20`, or 6-change `Z1`/`S4` with penalty `5`-`7`).

We add `&& finals[j].harm <= finals[i].harm + NOISE_FLOOR_VEH_H` to `consistent` (matching `simpler` and the existing `detour` exemption in `consistent`). A larger package that cuts less and does not reduce worst-block harm by more than `NOISE_FLOOR_VEH_H` is still dropped with the same note.

### Decision 3: Seed confirmed low-spillover winners and confirm on unused seeds `701-710`

Seeds `1-3` were used for discovery, `101-110`, `401-410`, and `501-510` were used in prior runs, and `601-610` were read to confirm the 15-package comparison shortlist. The new Rockridge search adds the nine confirmed low-spillover packages (`R1`, `Q8`, `Q1`, `H3`, `Q22`, `Z1`, `S4`, `M1`, `M2`) as hand seeds in `data/proposals/rockridge.seeds.json` (`cap: 55` so prior seeds remain alongside them), runs `./target/release/explore` with `--harm-weight 0.5 --candidates 120 --beam 5 --depth 6 --expand 12 --finalists 16 --options 6 --screen-minutes 20 --minutes 60 --ban-sets --max-turn-bans 5`, and confirms the frozen shortlist on fresh unused seeds `701-710`.

### Confirmation outcome (`701-710`)

Across the 10 unused confirmation seeds `701-710` and three periods (`pm_peak`, `am_peak`, `midday`; baseline `505` through cars/h, wall time `5510 s` on 12 jobs, `harmWeight: 0.5`), `explore` published six options (`data/proposals/rockridge.md`), with every adjacent pair resolved on the paired 10-seed comparison:
- `p1` (`most-removed-no-turn-bans`, hand seed, 6 filters): `-77%` (`505` to `117` through cars/h, 95% CI `-402` to `-373`), resident detour `+16.5 s/request`, PM worst all-traffic block `60th Street` east of `Colby` (`+197` all cars/h, penalty `178`).
- `p2` (found by search under `harm_weight = 0.5`, 6 changes with `top-5` turn bans and `Dana & North` filter): `-63%` (`505` to `187` through cars/h, 95% CI `-331` to `-304`), resident detour `+12.4 s/request`, PM worst all-traffic block `McAuley Street` between `Colby` and `Ayala` (`+56` all cars/h, penalty `38`), AM `61st` (`+49`, penalty `39`), midday `62nd` (`+44`, penalty `28`).
- `p3` (`most-removed`, `no-turn-bans`, hand seed `Q1`, 4 pure modal filters + Martin and Ayala Slow Streets): `-54%` (`505` to `230` through cars/h, 95% CI `-282` to `-268`), resident detour `+4.4 s/request` (95% CI `+3.4` to `+5.3 s`), PM worst all-traffic block `60th Street` between `Howell` and `Canning` (`+36` all cars/h, penalty `18` on `61st`), AM `+26` (penalty `13`), midday `+22` (penalty `12`). `R1`, `Q8`, and `H3` fold onto `p3` as near-duplicate variants.
- `p4` (`least-detour`, hand seed, 6 changes): `-46%` (`505` to `271` through cars/h, 95% CI `-240` to `-228`), resident detour `+3.5 s/request` (95% CI `+2.4` to `+4.7 s`), PM worst all-traffic block `Martin Street` (`+73` all cars/h, penalty `57` on `Canning`).
- `p5` (`fewest-changes`, prior seed `M1`, 2 changes: `63rd & Hillegass` diverter + Colby Slow Street): `-30%` (`505` to `353` through cars/h, 95% CI `-164` to `-140`), resident detour `+1.3 s/request` (95% CI `+0.1` to `+2.4 s`), PM worst all-traffic block `62nd Street` between `Hillegass` and `Colby` (`+37` all cars/h, penalty `11`), AM `+23` (penalty `13`), midday `+16` (penalty `6`).
- `p6` (`no-closures`, hand seed `S4`, 6 pure Slow Streets on Colby, Hillegass, Martin, Forest, 62nd, and Ayala): `-28%` (`505` to `366` through cars/h, 95% CI `-150` to `-129`), resident detour `+2.2 s/request` (95% CI `+1.4` to `+2.9 s`), PM worst all-traffic block `Howell Street` (`+19` all cars/h, penalty `0`), AM `60th` (`+16`, penalty `6`), midday `63rd` (`+11`, penalty `0`), only `4` blocks with a resolved through-car increase.

## Risks / Trade-offs

- Higher `harm_weight` trades some raw cut-through reduction on `most-removed`, `no-closures`, and `fewest-changes` (`-52%` vs. `-71%`, `-33%` vs. `-43%`, `-29%` vs. `-35%` on seeds `601-610` against the prior `0.1` set) for smaller worst-block increases (`+34` vs. `+90`, `+27`-`+33` vs. `+63`, `+48`/penalty `27` vs. `+74`/penalty `64`) and shorter resident detours. `most-removed-no-turn-bans` continues to show the maximum raw reduction for comparison.
- Raising `harm_weight` changes which options `explore` publishes compared to the previous `0.1` run, so all downstream artifacts (`redistribution`, `results`, `llms`, `og`) must be cleared and regenerated before pushing to R2.
- The local checkout does not hold the raw OSM extract or raw counts, so the R2 push uses `push --only areas/` and updates only the `areas/*` keys in `data/manifest.json` while keeping the 22 source keys intact.
