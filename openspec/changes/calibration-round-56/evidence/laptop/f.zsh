#!/bin/zsh
# Round 56 follow-up (calibrated status restamp) at 77ff8d8: fingerprint gate, network re-import, the round-56 search again, generated data from a cleared slate, identity check.
set -u
source ${0:A:h}/env.zsh
R=target/rerun
log() { echo "$(now) $*" | tee -a ${W}/${R}/chain.log; }
step() { local name=$1; shift; log "${name}: start"; local S0=$(date +%s); "$@" > ${W}/${R}/${name}.log 2>&1; local RC=$?; log "${name}: exit=${RC} wall_s=$(( $(date +%s) - S0 ))"; return ${RC}; }
stop() { log "STOP: $*"; log "CHAIN F DONE (stopped)"; exit 1; }
cd ${W} || exit 1
mkdir -p ${R}
log "START chain F at $(git rev-parse --short HEAD)"
step build cargo build --release -p traffic-sim --bins || stop "release build failed"
FP=$(./target/release/fingerprint); echo ${FP} > ${R}/fingerprint.txt; log "fingerprint ${FP}"
[ "${FP}" = 3142ff3a8f8d129d7e2735334196b44f ] || stop "fingerprint ${FP} is not 3142ff3a8f8d129d7e2735334196b44f"
step wasm npm run wasm || stop "npm run wasm failed"
step check-wasm npm run -s check:wasm || stop "check:wasm failed"
# 1. Network
step import-osm npx tsx tools/import-osm.ts || stop "import-osm failed"
log "network $(h public/data/rockridge.network.json) areas $(h public/data/areas.json)"
[ "$(h public/data/rockridge.network.json)" = cd22055649274c65 ] || stop "network hash changed"
[ "$(h public/data/areas.json)" = 43fc5247b3d87b52 ] || stop "areas.json is $(h public/data/areas.json), expected 43fc5247b3d87b52"
for f in $(cd public/data && ls *.json); do cmp -s public/data/${f} ${R}/r56-out/public-data/${f} || log "after import-osm: ${f} differs from round 56"; done
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
# 2. Search, round-56 command, committed seeds file
[ "$(h data/proposals/rockridge.seeds.json)" = 4eb0b9ce16adc8b0 ] || stop "seeds file is not 4eb0b9ce16adc8b0"
step search target/release/explore --area rockridge --periods pm_peak,am_peak,midday --seeds 1-3 --confirm-seeds 101-110 --beam 5 --depth 6 --candidates 40 --expand 12 --finalists 12 --options 6 --screen-minutes 20 --minutes 60 --jobs 12 --ban-sets --max-turn-bans 5 || stop "the search failed"
log "proposals $(h public/data/rockridge.proposals.json), report $(h data/proposals/rockridge.md), seeds $(h data/proposals/rockridge.seeds.json)"
# 3. Generated data from a cleared slate
rm -rf public/data/results public/data/redistribution public/data/llms public/data/og
step redistribution npm run data:redistribution -- --jobs 12 || stop "data:redistribution failed"
step results npm run data:results -- --jobs 4 || stop "data:results failed"
step assumptions npm run data:assumptions || stop "data:assumptions failed"
step llms npm run data:llms || stop "data:llms failed"
step previews npm run data:previews || stop "data:previews failed"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
# 4. Identity check against the round-56 outputs
node ${0:A:h}/ident.cjs ${R}/r56-out/public-data public/data ${R}/identity.md > ${R}/identity-summary.txt 2>&1
log "identity: $(cat ${R}/identity-summary.txt)"
for f in rockridge.md rockridge.seeds.json; do cmp -s data/proposals/${f} ${R}/r56-out/${f} && log "data/proposals/${f} identical to round 56" || log "data/proposals/${f} differs from round 56"; done
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN F DONE"
