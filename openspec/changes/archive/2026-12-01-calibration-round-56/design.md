## Context

An external audit's fixes changed the simulator, the static assignment, the count fit and the membership loop (changes archived on 2026-12-01). Every published file carried the old simulator fingerprint. This round rebuilt the model and the published set on the fixed code; `runbook.md` is the laptop procedure, and the record entry ("Fifty-sixth round") has the results.

## Decisions

- D1 (lead): node delays are re-measured once on the fixed simulator and written if they changed (they did: signal 9 s, all-way stop 7, minor stop 14, circle 2).
- D2 (lead): the membership loop runs with a cap of eight passes under the pooled stop rule; at the cap the last pass is the result. The rule did not hold (ratios 1.27 to 1.53 at pass 7); the bound stays open for the project lead.
- D3 (lead): a new proposal search, not a restamp, because the model changed.
- D4 (project lead, 2026-12-01): publish round 56 although the round 55 keep rule fails on the fitted lines against the round 52 demand run on the fixed simulator. The round 52 demand was fitted to a simulator with the audit's bugs; held out improves (AM 15 to 17 of 19 on both seed sets) and the fitted changes are inside the spread between seed sets.
- D5 (project lead, 2026-12-01): accept validation deviation l1 as reviewed (its upper bound assumes left-turners wait in the through lane, and a reachable pocket lifts capacity above it).
- D6 (project lead, 2026-12-01): repair validation case i2 before deciding on it. The trace found the case's 53 degree gore made the diverge a 4 m/s right turn that capped supply; the case now models the gore as at the SR-24 gores and reports the mean of seeds 1 to 10, and passes. Its band is unchanged.
- D7 (project lead, 2026-12-01): adopt the assessment's suggested status, calibrated, and rerun the search so that the proposals file records it (explore copies the status from `areas.json` and does not use it otherwise, so the figures must come out the same).

## Risks / Trade-offs

- The keep rule as written was overridden by the project lead (D4); the record says so.
- The stop rule never fired; a pass beyond eight could still move individual stations.
