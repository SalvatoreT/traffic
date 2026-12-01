#!/bin/zsh
# Round 56, runbook step 3: dry run, membership loop (cap 8 passes), npm run data, checks.
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
log "START chain B2 at $(git rev-parse --short HEAD), fingerprint $(./target/release/fingerprint)"
[ -e target/membership ] && stop "target/membership exists already"
[ -e target/membership-loop ] && stop "target/membership-loop exists already"
mm() { grep -iE '(split|station).{0,60}mismatch|mismatch.{0,60}(split|station)' "$1" | head -3; }
step dry-run npx tsx tools/membership-loop.ts --dry-run || stop "dry run failed"
cp ${R}/dry-run.log ${R}/dry-run.txt
step loop env GATE_PRIOR_DUMP=${W}/${R}/node-prior.json npx tsx tools/membership-loop.ts --jobs 12 --iterations 8 --report ${R}/membership-loop.md || stop "membership loop failed (see ${R}/loop.log)"
[ -n "$(mm ${R}/loop.log)" ] && stop "the loop log reports a split or stations mismatch: $(mm ${R}/loop.log)"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed during the loop"
log "loop stop lines: $(grep -iE 'stop|converg|pass [0-9]+ ' ${R}/loop.log | tail -6 | tr '\n' ' | ')"
mkdir -p ${R}/after-loop
cp target/membership/*.json ${R}/after-loop/ 2>/dev/null
cp public/data/rockridge.demand.json ${R}/after-loop/demand.json
[ -f target/validation/rockridge.demand.json ] && cp target/validation/rockridge.demand.json ${R}/after-loop/cv-demand.json
cp data/demand/rockridge.fit*.md ${R}/after-loop/ 2>/dev/null
log "after loop: demand $(h public/data/rockridge.demand.json) cv $([ -f target/validation/rockridge.demand.json ] && h target/validation/rockridge.demand.json) membership $(h target/membership/rockridge.membership.json) training $(h target/membership/rockridge.membership-training.json)"
step data npm run data || stop "npm run data failed"
[ -n "$(mm ${R}/data.log)" ] && stop "npm run data reports a split or stations mismatch: $(mm ${R}/data.log)"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed during npm run data"
log "after data: network $(h public/data/rockridge.network.json) demand $(h public/data/rockridge.demand.json) cv $(h target/validation/rockridge.demand.json)"
cmp -s public/data/rockridge.demand.json ${R}/after-loop/demand.json && log "shipped demand identical to the loop's final build" || log "shipped demand differs from the loop's final build"
cmp -s target/validation/rockridge.demand.json ${R}/after-loop/cv-demand.json && log "cv demand identical to the loop's final build" || log "cv demand differs from the loop's final build"
SM=$(grep -il 'static membership' data/demand/rockridge.fit*.md | tr '\n' ' '); log "static membership in fit reports: ${SM:-none}"
[ -f target/validation/rockridge.stations.json ] && log "target/validation/rockridge.stations.json exists ($(h target/validation/rockridge.stations.json))" || log "target/validation/rockridge.stations.json MISSING"
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN B2 DONE"
