# Change: Raise harm weight to 0.5 and publish cleaner, lower-spillover Rockridge proposals

## Why

Even after fixing proposal selection blind spots in commit `9e12821`, every published Rockridge option (`p1`-`p6`) still added `+55` to `+204` all cars/h onto at least one residential block (mostly local traffic funneled onto `60th`, `61st`, or `57th`, or northern bypass traffic pushed onto `North` and `Dana`), and several options mixed five or six disparate measures.

Two settings in `explore` caused that outcome:
1. `Params::new` defaulted `harm_weight` to `0.1`, where `+100` extra all-traffic cars/h on one quiet side street cost only `10` percentage points of neighborhood cut-through reduction.
2. The Pareto-consistent listing filter in `keep_pool` (`crates/sim/src/explore/report.rs`) compared only change count and cut-through reduction, ignoring worst-block harm. A smaller high-spillover package (such as `p3` with 5 changes and penalty `46`, or `p6` with 2 changes and penalty `64`) dropped a larger low-spillover package (such as `R1` with 6 changes and penalty `20`, or `Z1`/`S4` with penalty `5`-`7`) even when the larger package scored much higher under a spillover-aware weight.

Independent 10-seed confirmation on unused seeds `601-610` (`pm_peak`, `am_peak`, `midday`, baseline `512.2` through cars/h) confirmed that clean packages discovered on seeds `1-3` slash worst-block increases and resident detours while keeping strong cut-through reductions:
- `R1` (3 filters + 1 diverter + Slow Streets on Martin and Ayala, zero turn bans): `-52.0%` through cars, `+34` PM worst all-car rise (penalty `25`), `+5.4 s` detour (vs. `p2`'s `+90` PM rise, penalty `75`, `+21.1 s` detour).
- `Q8` (5 changes: 4 pure modal filters + Martin Slow Street, zero diverters/one-ways/bans): `-51.0%` through cars, `+41` PM rise (penalty `24`), `+3.9 s` detour (vs. `p5`'s `-43.9%`, `+101` PM rise on Martin).
- `Q22` / `Z1` / `S4` (zero-closure Slow Street packages): `-27.3%` to `-32.8%` through cars, ranking penalty `5`-`7`, `+1.1`-`+2.3 s` detour (vs. `p4`'s penalty `39`, `+63` on 57th, `+10.9 s` detour).
- `M1` (2 changes: `63rd & Hillegass` diverter + Colby Slow Street): `-29.2%`, penalty `27`, `3` blocks past through-car noise band, `+1.5 s` detour (vs. `p6`'s penalty `64`, `+74` on North St, `22` blocks past noise).

## What Changes

- Raise `Params::new`'s default `harm_weight` from `0.1` to `0.5` in `crates/sim/src/explore/mod.rs` (0.5 percentage points of cut-through reduction per veh/h of worst-block all-traffic increase past its noise band, an assumption), update the CLI help text in `crates/sim/src/bin/explore.rs`, update `Objective::MostRemoved`'s rule string in `crates/sim/src/explore/objectives.rs`, and update `data/proposals/README.md`.
- Update the Pareto-consistent listing check in `keep_pool` (`crates/sim/src/explore/report.rs`) so a smaller finalist drops a larger finalist only when the smaller one does not have clearly higher harm (`finals[j].harm <= finals[i].harm + NOISE_FLOOR_VEH_H`), matching the simpler-package rule directly above it.
- Keep `crates/sim/src/explore/bench.rs` and the recorded `data/search-benchmark/*.json` cases pinned to their stored `"harmWeight": 0.1` so benchmark compatibility is preserved.
- Seed the confirmed low-spillover packages (`R1`, `Q8`, `Q1`, `H3`, `Q22`, `Z1`, `S4`, `M1`, `M2`) into `data/proposals/rockridge.seeds.json`, rerun `./target/release/explore` with `--harm-weight 0.5` on discovery seeds `1-3` and fresh unused confirmation seeds `701-710`, regenerate redistribution, precomputed results, LLM text pages, and Open Graph link previews, and push the served `/data` files to R2. On confirmation seeds `701-710` (baseline `505` through cars/h), the published set (`p1`-`p6`) spans `-77%` (`p1`, `most-removed-no-turn-bans`), `-63%` (`p2`, found by search, PM worst `+56` all cars/h), `-54%` (`p3`, `most-removed` and `no-turn-bans`, 4 pure modal filters + Martin & Ayala Slow Streets, PM worst `+36`, penalty `18`, `+4.4 s` detour), `-46%` (`p4`, `least-detour`, `+3.5 s`), `-30%` (`p5`, `fewest-changes`, 2 changes, PM worst `+37`, penalty `11`, `+1.3 s`), and `-28%` (`p6`, `no-closures`, 6 pure Slow Streets, PM worst `+19`, PM penalty `0`, `+2.2 s`).

## Impact

- Affected code: `crates/sim/src/explore/{mod,objectives,report}.rs`, `crates/sim/src/bin/explore.rs`, `crates/sim/tests/{explore,objectives}.rs`.
- Simulator fingerprint (`3142ff3a8f8d129d7e2735334196b44f`) and `REPORT_METHOD` (`paired-t-4`) do not change because `crates/sim/fingerprint.rs` excludes `src/explore` and `src/bin`. No change to the network, demand, calibration, or deployed Worker code.
- Affected data and docs: `data/proposals/{README.md,rockridge.md,rockridge.seeds.json}`, `data/manifest.json`, `openspec/specs/proposals/spec.md`, and R2-served `public/data/{rockridge.proposals.json,redistribution/rockridge/*,results/rockridge/*,llms/*,og/*}`.
