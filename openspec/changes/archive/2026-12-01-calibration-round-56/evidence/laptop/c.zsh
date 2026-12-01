#!/bin/zsh
# Round 56, runbook steps 4 to 6: validation, ten-seed assessment, new proposal search, generated data. Nothing is uploaded.
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
FP=$(./target/release/fingerprint)
log "START chain C at $(git rev-parse --short HEAD), fingerprint ${FP}"
# 4. Validation and assessment
step validate ./target/release/validate || stop "validate failed"
cp ${R}/validate.log ${R}/validate.txt
log "validation diff: $(git diff --stat data/calibration/validation.md data/calibration/validation.json | tail -1)"
step assess npm run assess -- --publish --noise --jobs 12 || stop "assessment failed"
log "assessment: $(grep -iE 'suggested status|status:' ${R}/assess.log | head -2 | tr '\n' ' ')"
log "noise $(h public/data/rockridge.noise.json); split unchanged: $(git diff --quiet data/demand/rockridge.split.json && echo yes || echo NO)"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
# 5. New proposal search (option A, lead decision), the published command of cap-turn-bans
echo "target/release/explore --area rockridge --periods pm_peak,am_peak,midday --seeds 1-3 --confirm-seeds 101-110 --beam 5 --depth 6 --candidates 40 --expand 12 --finalists 12 --options 6 --screen-minutes 20 --minutes 60 --jobs 12 --ban-sets --max-turn-bans 5" > ${R}/search-command.txt
log "seeds file before the search $(h data/proposals/rockridge.seeds.json)"
step search target/release/explore --area rockridge --periods pm_peak,am_peak,midday --seeds 1-3 --confirm-seeds 101-110 --beam 5 --depth 6 --candidates 40 --expand 12 --finalists 12 --options 6 --screen-minutes 20 --minutes 60 --jobs 12 --ban-sets --max-turn-bans 5 || stop "the search failed (see ${R}/search.log)"
[ -f public/data/rockridge.proposals.json ] || stop "the search produced no proposals file"
cmp -s public/data/rockridge.proposals.json ${R}/pd-before/rockridge.proposals.json && stop "the proposals file was not rewritten"
log "proposals $(h public/data/rockridge.proposals.json), report $(h data/proposals/rockridge.md), seeds $(h data/proposals/rockridge.seeds.json)"
# 6. Generated data, from a clean slate so the indexes list only new files
rm -rf public/data/results public/data/redistribution public/data/llms public/data/og
step redistribution npm run data:redistribution -- --jobs 12 || stop "data:redistribution failed"
step results npm run data:results -- --jobs 4 || stop "data:results failed"
step assumptions npm run data:assumptions || stop "data:assumptions failed"
step llms npm run data:llms || stop "data:llms failed"
step previews npm run data:previews || stop "data:previews failed"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
log "final: network $(h public/data/rockridge.network.json) demand $(h public/data/rockridge.demand.json) cv $(h target/validation/rockridge.demand.json) noise $(h public/data/rockridge.noise.json) proposals $(h public/data/rockridge.proposals.json) assumptions $(h public/data/rockridge.assumptions.json 2>/dev/null)"
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN C DONE"
