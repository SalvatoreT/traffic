#!/bin/zsh
# Round 56, runbook step 2 after the node delays were written and committed: rebuild, new fingerprint, check:wasm, network re-import and its check.
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
log "START chain B1 at $(git rev-parse --short HEAD)"
step build2 cargo build --release -p traffic-sim --bins || stop "release build after node delays failed"
FP=$(./target/release/fingerprint); echo ${FP} > ${R}/fingerprint.txt; log "fingerprint after node delays ${FP} (before: $(cat ${R}/fingerprint.before.txt 2>/dev/null))"
step wasm2 npm run wasm || stop "npm run wasm failed"
step check-wasm2 npm run -s check:wasm || stop "check:wasm failed after node delays"
step import-osm npx tsx tools/import-osm.ts || stop "import-osm failed"
log "network $(h ${R}/pd-before/rockridge.network.json) -> $(h public/data/rockridge.network.json)"
node ${0:A:h}/netcmp.cjs ${R}/pd-before/rockridge.network.json public/data/rockridge.network.json > ${R}/network-diff.txt 2>&1
NRC=$?
log "$(tail -1 ${R}/network-diff.txt)"
[ ${NRC} = 0 ] || stop "network changed beyond leftLanes on links 1051 and 3898 (see ${R}/network-diff.txt)"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
for f in $(cd public/data && ls *.json); do [ -f ${R}/pd-before/${f} ] && ! cmp -s public/data/${f} ${R}/pd-before/${f} && log "public/data/${f} changed: $(h ${R}/pd-before/${f}) -> $(h public/data/${f})"; done
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN B1 DONE"
