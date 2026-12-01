#!/bin/zsh
# Round 56 keep-rule diagnostics (lead addition): candidate on seeds 11-20, and the published round-52 demands on the new simulator on seeds 1-10 and 11-20.
# All three are --diagnostic with a suffix: they write their own assessment file and variant folder, never the published set.
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
log "START chain E at $(git rev-parse --short HEAD), fingerprint $(./target/release/fingerprint); r52 demand $(h ${R}/r52/demand.json) cv $(h ${R}/r52/cv-demand.json)"
P0=$(cat data/calibration/rockridge.assessment.md public/data/rockridge.noise.json | shasum -a 256 | cut -c1-16)
step kr-r56-s11 npm run assess -- --diagnostic --suffix r56-s11 --seeds 11-20 --noise --jobs 12 || stop "candidate seeds 11-20 failed"
step kr-r52-s1 npm run assess -- --diagnostic --suffix r52-on-new-s1 --seeds 1-10 --noise --jobs 12 --demand ${R}/r52/demand.json --cv-demand ${R}/r52/cv-demand.json || stop "r52 on new, seeds 1-10, failed"
step kr-r52-s11 npm run assess -- --diagnostic --suffix r52-on-new-s11 --seeds 11-20 --noise --jobs 12 --demand ${R}/r52/demand.json --cv-demand ${R}/r52/cv-demand.json || stop "r52 on new, seeds 11-20, failed"
P1=$(cat data/calibration/rockridge.assessment.md public/data/rockridge.noise.json | shasum -a 256 | cut -c1-16)
log "published assessment and noise untouched: $([ ${P0} = ${P1} ] && echo yes || echo NO)"
mkdir -p ${R}/keep-rule
for s in r56-s11 r52-on-new-s1 r52-on-new-s11; do cp data/calibration/rockridge.assessment-${s}.md ${R}/keep-rule/ && log "assessment-${s}: $(grep -m1 -iE '^Suggested status|DIAGNOSTIC' data/calibration/rockridge.assessment-${s}.md | cut -c1-200)"; done
node ${0:A:h}/kr.cjs r52-s1=${R}/keep-rule/rockridge.assessment-r52-on-new-s1.md r56-s1=data/calibration/rockridge.assessment.md r52-s11=${R}/keep-rule/rockridge.assessment-r52-on-new-s11.md r56-s11=${R}/keep-rule/rockridge.assessment-r56-s11.md > ${R}/keep-rule/keep-rule.json 2>&1 || log "extractor failed"
log "git status: $(git status --short | tr '\n' ';')"
log "CHAIN E DONE"
