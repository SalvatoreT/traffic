# Sourced by the round-56 laptop chain scripts.
MAIN=/Users/sal/Developer/traffic
BATCH=${MAIN}/.claude/worktrees/batch
W=${MAIN}/.claude/worktrees/traffic-r56
SHA=b24c7890df689881f4366cfdcf889cee8218d5b3
OLD_FP=6b886c8f52ee07397773ddd0ebbcb447
R=target/round
export PATH="${HOME}/.cargo/bin:${PATH}"
now() { date '+%Y-%m-%d %I:%M:%S %p %Z'; }
log() { echo "$(now) $*" | tee -a ${W}/${R}/chain.log; }
h() { shasum -a 256 "$1" | cut -c1-16; }
step() { local name=$1; shift; log "${name}: start"; local S0=$(date +%s); "$@" > ${W}/${R}/${name}.log 2>&1; local RC=$?; log "${name}: exit=${RC} wall_s=$(( $(date +%s) - S0 ))"; return ${RC}; }
stop() { log "STOP: $*"; log "CHAIN DONE (stopped)"; exit 1; }
