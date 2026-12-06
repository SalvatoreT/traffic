# Tasks

## 1. Picture similarity and finalist selection fixes

- [x] 1.1 Update `similar::similar` in `crates/sim/src/explore/similar.rs` so `Why::Picture` does not fold two packages when one cuts more through cars and the other has a smaller largest all-car rise on one block by more than the rise noise (`Figures::of`, `NOISE_FLOOR_VEH_H`), and verify with new unit tests in `crates/sim/tests/explore.rs` and `crates/sim/tests/objectives.rs`.
- [x] 1.2 Add distinct-place finalist supplementation for `BeamLimit::main(p)` in `crates/sim/src/explore/report.rs` while keeping `pick_finalists` and `bench::finalists` unchanged, and verify `cargo test -p traffic-sim --test search_bench --test explore --test objectives` passes.

## 2. Candidate ban-set collapse on reload and check

- [x] 2.1 Add `bansets::collapse_with_cands` in `crates/sim/src/explore/bansets.rs` and invoke it on `warm_start` and `known` packages in `report::explore` and in `check::check_links`, then verify with a new test in `crates/sim/tests/ban_sets.rs` that a seed holding `top-k` bans plus another change collapses against `cands` and passes the depth check.
- [x] 2.2 Rebuild `./target/release/explore` and `./target/release/fingerprint` and verify `./target/release/fingerprint` still outputs `3142ff3a8f8d129d7e2735334196b44f`.

## 3. Rockridge proposal search and downstream data regeneration

- [x] 3.1 Add the discovery-selected candidate links (`C1`, `C2b`, `C2a`, `C2c`, `C3`, `C4`, `C5a`, `C5b`) as hand seeds in `data/proposals/rockridge.seeds.json` (`cap: 45`), update the similarity rule note in `data/proposals/README.md`, and run `./target/release/explore` for `rockridge` with `--seeds 1-3 --confirm-seeds 501-510 --candidates 120 --beam 5 --depth 6 --expand 12 --finalists 16 --options 6 --screen-minutes 20 --minutes 60 --ban-sets --max-turn-bans 5`, verifying `public/data/rockridge.proposals.json` and `data/proposals/rockridge.md` carry current hashes and `confirmation` role on seeds `501-510`.
- [x] 3.2 Build WASM (`npm run wasm` and `npm run check:wasm`), clear stale generated directories (`public/data/{redistribution,results,llms,og}`), and run `npm run data:redistribution`, `npm run data:results`, `npm run data:llms`, and `npm run data:previews`, verifying no LLM page contains `"Out of date"` and `public/data/*/index.json` lists only current files.

## 4. Verification and R2 upload

- [x] 4.1 Run the full Rust and TypeScript test suites (`npm test` and `npm run build`) and verify all tests and typechecks pass with matching network, demand, and simulator hashes across all generated files.
- [x] 4.2 Upload the updated `/data` files to R2 (`npm run data:push` using the `traffic-upload` 1Password environment) and verify `data/manifest.json` updates cleanly and every tracked file stays under the 200 KB pre-commit limit. This checkout has no OSM extract or raw counts, so the upload ran as `push --only areas/` and the manifest's `areas/*` keys were updated separately, keeping the 22 source keys.

## Workflow follow-up

- Archive the OpenSpec change with `./node_modules/.bin/openspec archive improve-proposal-selection-and-rockridge-set --yes` once verification and R2 upload succeed.
