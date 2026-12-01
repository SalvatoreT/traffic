#!/bin/zsh
# Round 56b, attempt 2 (lead decision A): the round-56 search from round 56's starting seeds file (178302f7…), generated data from a cleared slate, identity check.
set -u
source ${0:A:h}/env.zsh
R=target/rerun
log() { echo "$(now) $*" | tee -a ${W}/${R}/chain.log; }
step() { local name=$1; shift; log "${name}: start"; local S0=$(date +%s); "$@" > ${W}/${R}/${name}.log 2>&1; local RC=$?; log "${name}: exit=${RC} wall_s=$(( $(date +%s) - S0 ))"; return ${RC}; }
stop() { log "STOP: $*"; log "CHAIN F2 DONE (stopped)"; exit 1; }
cd ${W} || exit 1
log "START chain F2 (attempt 2) at $(git rev-parse --short HEAD)"
FP=$(./target/release/fingerprint); echo ${FP} > ${R}/fingerprint.txt; log "fingerprint ${FP}"
[ "${FP}" = 3142ff3a8f8d129d7e2735334196b44f ] || stop "fingerprint ${FP} is not 3142ff3a8f8d129d7e2735334196b44f"
log "network $(h public/data/rockridge.network.json) demand $(h public/data/rockridge.demand.json) areas $(h public/data/areas.json)"
[ "$(h public/data/rockridge.network.json)" = cd22055649274c65 ] || stop "network hash changed"
[ "$(h public/data/rockridge.demand.json)" = 83b9ed27ae867ad3 ] || stop "demand hash changed"
[ "$(h public/data/areas.json)" = 43fc5247b3d87b52 ] || stop "areas.json is not 43fc5247b3d87b52"
[ "$(h data/proposals/rockridge.seeds.json)" = 178302f7d61191c6 ] || stop "starting seeds file is not 178302f7d61191c6"
step search target/release/explore --area rockridge --periods pm_peak,am_peak,midday --seeds 1-3 --confirm-seeds 101-110 --beam 5 --depth 6 --candidates 40 --expand 12 --finalists 12 --options 6 --screen-minutes 20 --minutes 60 --jobs 12 --ban-sets --max-turn-bans 5 || stop "the search failed"
log "proposals $(h public/data/rockridge.proposals.json), report $(h data/proposals/rockridge.md), seeds written back $(h data/proposals/rockridge.seeds.json) (expected 4eb0b9ce16adc8b0)"
rm -rf public/data/results public/data/redistribution public/data/llms public/data/og
step redistribution npm run data:redistribution -- --jobs 12 || stop "data:redistribution failed"
step results npm run data:results -- --jobs 4 || stop "data:results failed"
step assumptions npm run data:assumptions || stop "data:assumptions failed"
step llms npm run data:llms || stop "data:llms failed"
step previews npm run data:previews || stop "data:previews failed"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
node ${0:A:h}/ident.cjs ${R}/r56-out/public-data public/data ${R}/identity.md > ${R}/identity-summary.txt 2>&1
log "identity: $(cat ${R}/identity-summary.txt)"
for f in rockridge.md rockridge.seeds.json; do cmp -s data/proposals/${f} ${R}/r56-out/${f} && log "data/proposals/${f} identical to round 56" || log "data/proposals/${f} differs from round 56"; done
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN F2 DONE"
