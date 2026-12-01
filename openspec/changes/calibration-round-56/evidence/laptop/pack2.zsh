#!/bin/zsh
# Round 56 calibrated-status rerun pack: gzip -9 -n ustar archives split into 190000-byte parts, FILES.txt, SHA256SUMS, round trip.
#   publish-data.tar.gz      public/data/{rockridge.*.json, areas.json, results, redistribution, llms, og}
#   publish-evidence.tar.gz  target/rerun logs, identity check and fingerprint (without the round-56 copy in r56-out)
set -u
source ${0:A:h}/env.zsh
cd ${W} || exit 1
CH=openspec/changes/calibration-round-56
P=${CH}/evidence/laptop-rerun
TMP=${TMPDIR:-/tmp}/r56b-pack; rm -rf ${TMP}; mkdir -p ${TMP}
TAR() { COPYFILE_DISABLE=1 tar --format ustar --no-xattrs --no-mac-metadata --uid 0 --gid 0 --uname root --gname root "$@"; }
size() { wc -c < $1 | tr -d " "; }
rm -rf ${P}; mkdir -p ${P}
DATA=(${(f)"$(ls public/data/rockridge.*.json public/data/areas.json | LC_ALL=C sort)"} ${(f)"$(find public/data/results public/data/redistribution public/data/llms public/data/og -type f | LC_ALL=C sort)"})
EVID=(${(f)"$(find target/rerun -type f -not -path 'target/rerun/r56-out/*' | LC_ALL=C sort)"})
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
mkdir -p ${CH}/evidence/laptop && cp ${0:A:h}/{f,f2,pack2}.zsh ${0:A:h}/ident.cjs ${CH}/evidence/laptop/
RT=${TMP}/roundtrip; mkdir -p ${RT}
cat ${P}/publish-data.tar.gz.part-* | tar -xzf - -C ${RT}
cat ${P}/publish-evidence.tar.gz.part-* | tar -xzf - -C ${RT}
BAD=0; while IFS=$'\t' read -r fp sz sum kind; do s=$(shasum -a 256 ${RT}/${fp} | cut -d' ' -f1); [ "${s}" = "${sum}" ] || { echo "MISMATCH ${fp}"; BAD=1; }; done < ${P}/FILES.txt
echo "files $(wc -l < ${P}/FILES.txt | tr -d ' ') ($(grep -c 'data$' ${P}/FILES.txt) data), raw bytes $(awk -F'\t' '{s+=$2} END {print s}' ${P}/FILES.txt); data archive $(size ${TMP}/publish-data.tar.gz) bytes in $(ls ${P}/publish-data.tar.gz.part-* | wc -l | tr -d ' ') parts, evidence $(size ${TMP}/publish-evidence.tar.gz) bytes in $(ls ${P}/publish-evidence.tar.gz.part-* | wc -l | tr -d ' ') parts; round trip $([ ${BAD} = 0 ] && echo OK || echo FAILED)"
[ ${BAD} = 0 ] || exit 1
for f in ${P}/* ${CH}/evidence/laptop/*; do [ $(size ${f}) -le 190000 ] || { echo "${f} is over 190000 bytes"; exit 1; }; done
