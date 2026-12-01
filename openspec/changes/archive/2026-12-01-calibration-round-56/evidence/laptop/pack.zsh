#!/bin/zsh
# Round 56 pack (adapted from openspec/changes/archive/2026-11-24-cap-turn-bans/laptop/pack.zsh): gzip -9 -n ustar archives split into 190000-byte parts, FILES.txt, SHA256SUMS, round trip.
#   publish-data.tar.gz      public/data (rockridge.*.json, areas.json, results, redistribution, llms, og), the cv demand and stations, the two membership files
#   publish-evidence.tar.gz  target/round (logs, dry run, loop report, node priors, node-delay seed reports, keep-rule diagnostics), without the copies of published or duplicate files
# Commits into openspec/changes/calibration-round-56/evidence/laptop-run/ on the worktree's HEAD (detached on salvatoret/audit-round-56) and pushes HEAD to that branch. Never main, no data bucket, no token, no /api/.
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
CH=openspec/changes/calibration-round-56
P=${CH}/evidence/laptop-run
TMP=${TMPDIR:-/tmp}/r56-pack; rm -rf ${TMP}; mkdir -p ${TMP}
TAR() { COPYFILE_DISABLE=1 tar --format ustar --no-xattrs --no-mac-metadata --uid 0 --gid 0 --uname root --gname root "$@"; }
size() { wc -c < $1 | tr -d " "; }
rm -rf ${P}; mkdir -p ${P} ${CH}/evidence/laptop
DATA=(${(f)"$(ls public/data/rockridge.*.json public/data/areas.json | LC_ALL=C sort)"} ${(f)"$(find public/data/results public/data/redistribution public/data/llms public/data/og -type f | LC_ALL=C sort)"} target/validation/rockridge.demand.json target/validation/rockridge.stations.json target/membership/rockridge.membership.json target/membership/rockridge.membership-training.json)
# Evidence: everything in target/round except the copies of the published set (pd-before, r52), the pre-fix llms/og (identical to the final ones) and after-loop files identical to the final ones.
EVID=()
for f in ${(f)"$(find ${R} -type f -not -path "${R}/pd-before/*" -not -path "${R}/r52/*" -not -path "${R}/before-l1-fix/llms/*" -not -path "${R}/before-l1-fix/og/*" | LC_ALL=C sort)"}; do
  case ${f} in
    ${R}/after-loop/demand.json) cmp -s ${f} public/data/rockridge.demand.json && continue;;
    ${R}/after-loop/cv-demand.json) cmp -s ${f} target/validation/rockridge.demand.json && continue;;
    ${R}/after-loop/rockridge.membership.json) cmp -s ${f} target/membership/rockridge.membership.json && continue;;
    ${R}/after-loop/rockridge.membership-training.json) cmp -s ${f} target/membership/rockridge.membership-training.json && continue;;
  esac
  EVID+=(${f})
done
for f in ${DATA} ${EVID}; do [ -f ${f} ] || { echo "missing ${f}"; exit 1; }; done
for f in ${DATA} ${EVID}; do printf '%s\t%s\t%s\t%s\n' "${f}" "$(size ${f})" "$(shasum -a 256 ${f} | cut -d' ' -f1)" "$([[ " ${DATA[*]} " == *" ${f} "* ]] && echo data || echo evidence)"; done > ${P}/FILES.txt
TAR -cf - ${=DATA} | gzip -9 -n > ${TMP}/publish-data.tar.gz
TAR -cf - ${=EVID} | gzip -9 -n > ${TMP}/publish-evidence.tar.gz
split -b 190000 ${TMP}/publish-data.tar.gz ${P}/publish-data.tar.gz.part-
split -b 190000 ${TMP}/publish-evidence.tar.gz ${P}/publish-evidence.tar.gz.part-
{
  awk -F'\t' '{print $3"  "$1}' ${P}/FILES.txt
  echo "$(shasum -a 256 ${TMP}/publish-data.tar.gz | cut -d' ' -f1)  publish-data.tar.gz"
  echo "$(shasum -a 256 ${TMP}/publish-evidence.tar.gz | cut -d' ' -f1)  publish-evidence.tar.gz"
  for f in ${P}/*.part-*; do shasum -a 256 ${f}; done
} > ${P}/SHA256SUMS
cp ${0:A:h}/{env,a,b1,b2,c,d,e,pack}.zsh ${0:A:h}/{netcmp,kr}.cjs ${CH}/evidence/laptop/
RT=${TMP}/roundtrip; mkdir -p ${RT}
cat ${P}/publish-data.tar.gz.part-* | tar -xzf - -C ${RT}
cat ${P}/publish-evidence.tar.gz.part-* | tar -xzf - -C ${RT}
BAD=0; while IFS=$'\t' read -r fp sz sum kind; do s=$(shasum -a 256 ${RT}/${fp} | cut -d' ' -f1); [ "${s}" = "${sum}" ] || { echo "MISMATCH ${fp}"; BAD=1; }; done < ${P}/FILES.txt
SUMMARY="files $(wc -l < ${P}/FILES.txt | tr -d ' ') ($(grep -c 'data$' ${P}/FILES.txt) data), raw bytes $(awk -F'\t' '{s+=$2} END {print s}' ${P}/FILES.txt); data archive $(size ${TMP}/publish-data.tar.gz) bytes in $(ls ${P}/publish-data.tar.gz.part-* | wc -l | tr -d ' ') parts, evidence $(size ${TMP}/publish-evidence.tar.gz) bytes in $(ls ${P}/publish-evidence.tar.gz.part-* | wc -l | tr -d ' ') parts; round trip $([ ${BAD} = 0 ] && echo OK || echo FAILED)"
echo ${SUMMARY}
[ ${BAD} = 0 ] || exit 1
for f in ${P}/* ${CH}/evidence/laptop/*; do [ $(size ${f}) -le 190000 ] || { echo "${f} is over 190000 bytes"; exit 1; }; done
echo ${SUMMARY} > ${TMP}/summary.txt
