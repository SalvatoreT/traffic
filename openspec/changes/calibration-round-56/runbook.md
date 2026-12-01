# Laptop runbook: calibration round 56 (audit fixes and speedups; M3 Pro, 12 cores)

Code: commit `8760f1e` on `salvatoret/jolly-hypatia-2pc12k` (the six audit fix changes and seven bit-identical speedup changes under `openspec/changes/`). Evidence branch: create `salvatoret/audit-round-56` from the commit that adds this runbook (`git fetch origin salvatoret/audit-round-56`) and commit evidence there; push with `git push origin HEAD:salvatoret/audit-round-56`. Report to the cloud lead session "(Cloud) Gemini 4 Carbon audit issues" (send_message) after each numbered step that has a STOP condition, and at the end.

Lead decisions for this round (2026-12-01): node delays are re-measured and written if they changed (step 2); the membership loop runs with `--iterations 8` and stops by the new pooled rule; proposals get a new search (step 5, option A); everything through `data:previews` runs on the laptop; no publishing.

Templates: `data/README.md` ("When the simulator fingerprint changes") and the restamp-round-52 and cap-turn-bans laptop scripts in `openspec/changes/archive/`. Times are from the 2026-11-21..24 runs. Total about 3 to 3.5 h. Stop at the first failure. No `data:push`, no `/api/`, no token, nothing to `main`.

Variables: `SHA` = the head of `salvatoret/audit-round-56` (8760f1e plus this runbook), `MAIN` = existing checkout, `BATCH` = a worktree holding the published `public/data`, `data/osm`, `data/demand/raw`, `W` = new worktree, `R=target/round` (logs).

## 1. Setup (about 20 min warm)
```
cd $MAIN && git fetch origin          # if the SSH agent is locked, fetch over HTTPS with the gh login
git worktree add --detach $W $SHA && cd $W
npm install                           # runs prepare (hooks, humanizer)
mkdir -p $R public/data data/osm data/demand
cp -R $BATCH/public/data/. public/data/; cp -R $BATCH/data/osm/. data/osm/; cp -R $BATCH/data/demand/raw data/demand/
cp -R public/data $R/pd-before        # published set, for comparisons. Else: npm run data:pull (needs wrangler login)
# do NOT copy target/membership: stale files make the loop refuse
cargo build --release -p traffic-sim --bins    # 4 min cold
./target/release/fingerprint | tee $R/fingerprint.txt   # must differ from 6b886c8f52ee07397773ddd0ebbcb447
npm run wasm && npm run check:wasm             # must pass (native = WASM)
cargo test --release -p traffic-sim            # about 4 min; includes the validate integration test
npx vitest run tools/ worker/ src && npm run typecheck   # about 2 min; rerun once if import-osm.test times out under load (seen 2026-11-23)
```
`npm test` is the full form (`cargo test --workspace` plus vitest); the laptop scripts ran the subset above.

## 2. Node delays, then network
`crates/sim/data/node-delays.json` is hashed into the fingerprint and is read by the router and the static assignment. `tools/node-delays.ts` writes it from kept seed reports (`calibrate --link-flows --keep-seeds`). Measure first, on the published network and demand, before any re-import:
```
./target/release/calibrate --area rockridge --period pm_peak --minutes 60 --scale 1 --seeds 1-10 --jobs 12 --link-flows --keep-seeds $R/nd-seeds   # 2-3 min
npx tsx tools/node-delays.ts --dir $R/nd-seeds --seeds 1-10 | tee $R/node-delays.txt    # prints only; no --write
git checkout data/calibration/reports 2>/dev/null; git status --short                    # calibrate may have written reports
```
Current constants: signal 10, allWayStop 8, minorStop 14, circle 4. If all four are equal after the tool's 0.5 s rounding, write nothing. If any differs (lead decision: expected after the signal, stop-control and lane-change fixes), write it: `npx tsx tools/node-delays.ts --dir $R/nd-seeds --seeds 1-10 --write`, commit `crates/sim/data/node-delays.json` on the evidence branch (`fix(data): node delays measured on the audit-fixed simulator`, with the usual Co-Authored-By/Claude-Session trailers of this repo's recent commits), then rebuild (`cargo build --release -p traffic-sim --bins`), record the new fingerprint, rerun `npm run wasm && npm run check:wasm`, `cargo test --release -p traffic-sim` (the validate test: bands that follow the simulated green share move with the node delays; refresh `crates/sim/data/validation/cases.json` from `validation.json` if they do) and `./target/release/validate`, and continue. Report old and new values. Measure once; do not iterate the measurement.

`data/demand/rockridge.control-delays*.json`: skip. The config has no `countFit.assignment.controlDelays` entry, so nothing reads them (only `tools/control-delays.ts` writes them).

Network (about 1 min):
```
npx tsx tools/import-osm.ts
```
Check against `$R/pd-before/rockridge.network.json`: the hash changes; ids and endpoints must not; only `leftLanes` of links 1051 and 3898 differ (`fix-demand-fit-audit` 3.6). Anything else: stop. `areas.json` may gain the `noise` pointer; harmless (restamp precedent).

## 3. Demand
Never run `npm run data:split` (the frozen `data/demand/rockridge.split.json` must stay byte-identical; `git diff --quiet` it at the end and after each build). If a build reports a split or stations mismatch, stop; do not re-freeze.
```
npx tsx tools/membership-loop.ts --dry-run | tee $R/dry-run.txt     # round 52 counts: 91 withheld; shipped PM 337 / AM 272 selected; compare, report differences
GATE_PRIOR_DUMP=$R/node-prior.json npx tsx tools/membership-loop.ts --jobs 12 --iterations 8 --report $R/membership-loop.md > $R/loop.log 2>&1
```
Cap 8 passes (lead decision; round 55 also capped at 8), seeds 1-10 on pass 0 and fresh 11-20, 21-30 on later passes, pooled stop rule 1.25 (may stop after pass 1 or 2). About 63 min for 3 passes (3,777 s in round 52). It writes `target/membership/rockridge.membership{,-training}.json` (with `simulated` tables) and rebuilds both demands. Then:
```
npm run data      # import-osm, shipped demand, training demand (cv), assumptions; about 17 min (1,017 s)
```
Checks: hashes `shasum -a 256 public/data/rockridge.{network,demand}.json target/validation/rockridge.demand.json | cut -c1-16`; `grep -i 'static membership' data/demand/rockridge.fit*.md` finds nothing; `target/validation/rockridge.stations.json` exists (new, `fix-cv-holdout-audit`); the loop log shows the stop decision. `fix-cv-holdout-audit` 4.3 expects shipped flows unchanged apart from the `build` header; with a new simulator the membership will probably move them. Report the difference.

Commit as evidence (tracked): `data/demand/rockridge.fit*.md`, `*.stations*.md`, `rockridge.stations.json`, `rockridge.through-membership.json`, `rockridge.station-membership-training.json`, `rockridge.audit.md`, `rockridge.groups.json`, whatever else `git status` shows under `data/demand` and `data/areas`. Pack as gzip parts (under 190,000 bytes each, with SHA256SUMS): the two membership files, `$R/*`, the dry run, `node-prior.*.json`. Pack template: `openspec/changes/archive/2026-11-24-cap-turn-bans/laptop/pack.zsh` (hardcodes its change name; adapt).

## 4. Validation and assessment
```
./target/release/validate | tee $R/validate.log       # 18 s; writes data/calibration/validation.{md,json}
git diff --stat data/calibration/validation.md data/calibration/validation.json   # expect empty or fingerprint/revision only: commit 5fc370c already reconciled them
npm run assess -- --publish --noise --jobs 12 | tee $R/assess.log   # seeds 1-10, am_peak,midday,pm_peak, plus the cv view (am, pm) automatically; 70 s to 3 min
```
`--publish` writes `data/calibration/reports/*` (the seed-1 reports of all three periods are among them), `rockridge.assessment.md`, `public/data/rockridge.noise.json`. The assessment now prints the cv column scored against the training target (`fix-cv-holdout-audit`). Record: suggested status, held-out counts (published: PM 15 of 18, AM 15 of 19), fitted counts (PM 79 of 89, AM 72 of 77), headline shares, baseline through cars (522.5 all-period mean; PM 793.7, AM 387.0, midday 386.8).

## 5. Proposals
The published file is stale on every key (fingerprint, hashes, `reportMethod` paired-t-3 to paired-t-4, `SAFETY_VERSION` 3), and `fix-interventions-audit` F1 changes the trips of every package with closures, so p1's 135.7 will move. This is a model change, so the "identical numbers" rule of `data/README.md` does not apply.

Option B, re-check (preview only): `target/release/explore --area rockridge --check '<link>'` for each published link (quote it: `#`, `;`, `~`). It runs the search's own full recheck and access check and prints; it writes no file (`data/proposals/README.md`: `--check` only prints; `--annotate` refuses stale groups). Unsure of the duration: roughly a minute or two a package. No path rewrites the published file from existing links, so B cannot be published.

Option A, new search (LEAD DECISION: run this; skip option B; the restamp, cap-turn-bans and `data/README.md` step 4 all rerun the search; `data/proposals/README.md`: "rerun the search after any" model change). Published command (`cap-turn-bans`), from `$W`:
```
target/release/explore --area rockridge --periods pm_peak,am_peak,midday --seeds 1-3 --confirm-seeds 101-110 --beam 5 --depth 6 --candidates 40 --expand 12 --finalists 12 --options 6 --screen-minutes 20 --minutes 60 --jobs 12 --ban-sets --max-turn-bans 5 > $R/search.log 2>&1
```
About 45 to 75 min (4,338 s on 2026-11-23; 2,736 s in the restamp). It rewrites `public/data/rockridge.proposals.json`, `data/proposals/rockridge.md` and `data/proposals/rockridge.seeds.json` (committed hash 178302f7d61191c6; keep it as input, commit the rewritten file since figures change). Keep `search.log`; report the `known packages`, `beam for` and `chose` lines and any package newly failing the access check (F2).

## 6. Generated data (laptop; about 15 to 30 min)
```
rm -rf public/data/results public/data/redistribution public/data/llms public/data/og
npm run data:redistribution -- --jobs 12     # 266 s for six packages in round 52; --force only if it skips a file as current
npm run data:results -- --jobs 4             # about 2 min; --force only if a file is kept
npm run data:assumptions
npm run data:llms
npm run data:previews
```
Clearing first means only new files are listed. Run all five here so the stamps (revision, fingerprint, dates) agree. The cloud reruns `data:llms` and `data:previews` only if it changes anything they read (`docs/*.md` guides, `public/data` files) after this; `data:push` stays in the cloud.

## 7. Evidence back, and the cloud lead's checks
Commit on the dev branch (the lead names it; 2026-11-24 it was `salvatoret/peaceful-fermi-dlwt0u`, unconfirmed for this round) under `openspec/changes/<round-change>/evidence/`: tracked outputs above plus gzip parts (under 190 KB, `FILES.txt`, `SHA256SUMS`, round trip checked) of `public/data/{rockridge.*.json,results,redistribution,llms,og}`, the membership files and `$R`. Report: fingerprint, the four hashes (network, demand, cv demand, noise), proposals hash, per-step wall times against the numbers above, every unexpected diff.

Cloud lead before `data:push`: checksums; one fingerprint everywhere (`fingerprint.txt`, `computed.simulator` in every proposals group, results and redistribution files, membership `evidence.simulator`, `validation.json`, assessment stamp, the WASM from `npm run wasm`); network and demand hashes equal across demand, proposals, results, redistribution, assumptions and the membership evidence; `computed.reportMethod` = `paired-t-4`; results carry safety version 3; `split.json` unchanged versus `main`; `public/data/*/index.json` list only current files; `npx vitest run tools/ worker/ src`; no "Out of date" text in `llms/*.md`.

## Unsure
- Whether `node-delays.json` needs rewriting at all (tasks say "rewrite"; I give measure-first).
- `calibrate --keep-seeds` without `--no-write` may touch tracked reports; I did not test it.
- Dev branch name, evidence folder name, `pack.zsh` reuse.
- Option B duration and whether `--check` uses seeds 1-3 or the confirm seeds.
- Whether the lead wants more than the default 3 loop passes (round 55 used 8).

## Notes for this round
- The demand loop is faster than the round-52 times above (change speed-up-demand-loop): periods fit in worker threads, both views build side by side from pass 1, the anchoring static fit is cached under the loop folder (`TRAFFIC_FIT_CACHE`), and the loop builds `fingerprint` and `pedestrian_routes` once and runs them directly. Report the new wall times.
- The pooled stop rule and fresh seeds per pass (change fix-demand-fit-audit, E7) mean `--resume` cannot reuse loop folders made before this round.
- Simulation speedups (changes speed-up-*) are bit-identical to the fixed code; any parity or check:wasm failure is a STOP.
- STOP conditions: test or check:wasm failure; network ids or endpoints change beyond leftLanes on links 1051 and 3898; split file changes; a build reports a stations or split mismatch; the search fails to produce a proposals file.
