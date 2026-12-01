#!/bin/zsh
# Round 56, runbook step 1 (setup, builds, tests) and the measuring half of step 2 (node delays printed, nothing written).
set -u
source ${0:A:h}/env.zsh
cd ${MAIN} || exit 1
[ -e ${W} ] && { echo "${W} exists already"; exit 1; }
git worktree add --detach ${W} ${SHA} || exit 1
cd ${W} || exit 1
mkdir -p ${R} public/data data/osm data/demand
log "START round 56 chain A, worktree ${W} at $(git rev-parse --short HEAD)"
step npm-install npm install || stop "npm install failed"
cp -R ${BATCH}/public/data/. public/data/ && cp -R ${BATCH}/data/osm/. data/osm/ && cp -R ${BATCH}/data/demand/raw data/demand/ || stop "copying the batch inputs failed"
log "batch copy: network $(h public/data/rockridge.network.json) demand $(h public/data/rockridge.demand.json) proposals $(h public/data/rockridge.proposals.json) osm $(h data/osm/rockridge.overpass.json)"
# Batch's proposals, areas and results are older than the live site; refresh them with plain GETs under /data/ (no credentials).
rm -rf public/data/results
step download npm run data:download -- --all || stop "data:download failed"
log "after download: network $(h public/data/rockridge.network.json) demand $(h public/data/rockridge.demand.json) proposals $(h public/data/rockridge.proposals.json) noise $(h public/data/rockridge.noise.json) areas $(h public/data/areas.json)"
cp -R public/data ${R}/pd-before
log "git status after copies: $(git status --short | tr '\n' ';')"
step build cargo build --release -p traffic-sim --bins || stop "release build failed"
FP=$(./target/release/fingerprint); echo ${FP} > ${R}/fingerprint.txt; log "fingerprint ${FP}"
[ "${FP}" != ${OLD_FP} ] || stop "fingerprint unchanged from ${OLD_FP}"
step wasm npm run wasm || stop "npm run wasm failed"
step check-wasm npm run -s check:wasm || stop "check:wasm failed (native and WASM differ)"
step cargo-test cargo test --release -p traffic-sim || stop "Rust tests failed"
log "cargo test: $(grep -E '^test result' ${R}/cargo-test.log | awk '{p+=$4; f+=$6; i+=$8} END {print p" passed, "f" failed, "i" ignored"}')"
if ! step vitest npx vitest run tools/ worker/ src; then
  if grep -q 'import-osm' ${R}/vitest.log && grep -qi 'timed out' ${R}/vitest.log; then
    log "vitest: import-osm timed out; rerunning once unmodified (runbook)"
    cp ${R}/vitest.log ${R}/vitest.first.log
    step vitest npx vitest run tools/ worker/ src || stop "TypeScript tests failed on the rerun"
  else
    stop "TypeScript tests failed"
  fi
fi
log "vitest: $(grep -E 'Tests ' ${R}/vitest.log | tail -1)"
step typecheck npm run -s typecheck || stop "typecheck failed"
log "STEP 1 DONE"
# Step 2, measuring half: published network and demand, seeds 1-10, kept seed reports; prints only.
step nd-calibrate ./target/release/calibrate --area rockridge --period pm_peak --minutes 60 --scale 1 --seeds 1-10 --jobs 12 --link-flows --keep-seeds ${R}/nd-seeds || stop "calibrate for node delays failed"
step nd-measure npx tsx tools/node-delays.ts --dir ${R}/nd-seeds --seeds 1-10 || stop "node-delays.ts failed"
cp ${R}/nd-measure.log ${R}/node-delays.txt
log "git status after calibrate: $(git status --short | tr '\n' ';')"
log "CHAIN A DONE"
