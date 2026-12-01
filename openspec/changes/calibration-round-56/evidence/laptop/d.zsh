#!/bin/zsh
# Round 56 after the l1 fix (lead decision): full Rust tests, published assessment again, noise comparison, text pages and previews.
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
log "START chain D at $(git rev-parse --short HEAD), fingerprint $(./target/release/fingerprint)"
mkdir -p ${R}/before-l1-fix
cp data/calibration/rockridge.assessment.md public/data/rockridge.noise.json ${R}/before-l1-fix/
cp -R public/data/llms public/data/og ${R}/before-l1-fix/
NOISE0=$(h public/data/rockridge.noise.json)
step cargo-test2 cargo test --release -p traffic-sim || stop "Rust tests failed after the l1 fix (see ${R}/cargo-test2.log)"
log "cargo test: $(grep -E '^test result' ${R}/cargo-test2.log | awk '{p+=$4; f+=$6; i+=$8} END {print p" passed, "f" failed, "i" ignored"}')"
step assess2 npm run assess -- --publish --noise --jobs 12 || stop "assessment failed"
log "assessment: $(grep -iE 'suggested status' data/calibration/rockridge.assessment.md | head -1 | cut -c1-300)"
NOISE1=$(h public/data/rockridge.noise.json)
log "noise ${NOISE0} -> ${NOISE1}"
[ "${NOISE0}" = "${NOISE1}" ] || stop "noise.json changed after the l1 fix; ask the lead before regenerating anything else"
step llms2 npm run data:llms || stop "data:llms failed"
step previews2 npm run data:previews || stop "data:previews failed"
git diff --quiet data/demand/rockridge.split.json || stop "split file changed"
log "llms changed files: $(diff -rq ${R}/before-l1-fix/llms public/data/llms | wc -l | tr -d ' '); og changed files: $(diff -rq ${R}/before-l1-fix/og public/data/og | wc -l | tr -d ' ')"
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN D DONE"
