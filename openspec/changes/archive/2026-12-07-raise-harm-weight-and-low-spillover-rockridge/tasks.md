# Tasks

## 1. Search penalty weight and Pareto-consistent listing

- [x] 1.1 Raise `Params::new`'s default `harm_weight` from `0.1` to `0.5` in `crates/sim/src/explore/mod.rs`, update CLI help in `crates/sim/src/bin/explore.rs`, remove the "light" phrasing from `Objective::MostRemoved`'s rule in `crates/sim/src/explore/objectives.rs`, and update `data/proposals/README.md`.
- [x] 1.2 Update `keep_pool`'s Pareto-consistent listing filter in `crates/sim/src/explore/report.rs` to check `finals[j].harm <= finals[i].harm + NOISE_FLOOR_VEH_H`, update `listed_options_beat_every_smaller_listed_option_on_through_cars` and add a lower-spillover regression test in `crates/sim/tests/explore.rs`, and verify `cargo test -p traffic-sim` passes and `./target/release/fingerprint` still outputs `3142ff3a8f8d129d7e2735334196b44f`.

## 2. Rockridge proposal search and downstream data regeneration

- [x] 2.1 Seed the nine confirmed low-spillover packages (`R1`, `Q8`, `Q1`, `H3`, `Q22`, `Z1`, `S4`, `M1`, `M2`) as hand seeds in `data/proposals/rockridge.seeds.json` (`cap: 55`), rebuild `./target/release/explore`, and run `./target/release/explore` for `rockridge` with `--periods pm_peak,am_peak,midday --seeds 1-3 --confirm-seeds 701-710 --candidates 120 --beam 5 --depth 6 --expand 12 --finalists 16 --options 6 --screen-minutes 20 --minutes 60 --ban-sets --max-turn-bans 5 --jobs 12`, verifying `public/data/rockridge.proposals.json` and `data/proposals/rockridge.md` record `harmWeight: 0.5`, current hashes, and `confirmation` role on seeds `701-710`.
- [x] 2.2 Clear stale generated directories (`public/data/{redistribution,results,llms,og}`), regenerate `data:redistribution`, `data:results`, `data:llms`, and `data:previews`, and verify hashes, simulator fingerprint, `index.json` completeness, and zero stale `"Out of date"` banners in LLM pages.

## 3. Verification, R2 upload, archive, and landing on main

- [x] 3.1 Run the Rust test suite (`cargo test --workspace --release`), TypeScript typecheck (`tsc --noEmit`), Vitest (`vitest run`), and production build (`vite build`), and record the confirmed `701-710` outcomes in `design.md` and `proposal.md`.
- [x] 3.2 Upload the updated `/data` files to R2 (`push --only areas/` using the `traffic-upload` 1Password environment), update only the `areas/*` entries in `data/manifest.json` while preserving the 22 source keys, read back the live proposals file, archive the OpenSpec change (`./node_modules/.bin/openspec archive raise-harm-weight-and-low-spillover-rockridge --yes`), and commit and push to `main`.
