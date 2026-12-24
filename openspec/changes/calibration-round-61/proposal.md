# Change: Fit the Colby St to Forest St movement and drop the ramp shares that contradict the counts (round 61)

## Why

The published model (round 56) carries 65 to 78% of the cars the volunteers counted on Colby St southbound between 61st St and 63rd St, in both peaks. The project lead asked on 2026-12-24 for the cause. It is in the demand build: the simulator delivers the cars the build gives it.

Two inputs explain the gap.

1. The volunteers counted 67 (AM) and 59 (PM) cars going straight from Colby St across Claremont Ave into Forest St. The parser skips those rows, because the count words the exit "Forest Street (straight, southeast)" where every other row says "toward southeast". The model sends 14 and 12 cars there.
2. The targets file says 8% of ramp traffic at Claremont Ave uses Colby St, and that 45% (southbound) and 47% (northbound) of Colby St traffic is freeway traffic. With the counts, both cannot hold. The fit settles between them by taking cars off Colby St.

A third input is a doubtful figure: 75 cars (PM) from Colby St to Claremont Ave northeast. The three exits then add up to 218 for a block that carries 162.

## What Changes

- The parser reads "X Street (straight, southeast)", so the Forest St movement becomes a count station.
- A new assumed movement gives it trips: 26% through cars and 74% from the study area.
- The demand config can leave a reading out of the fit (`volunteerCount.excludedMovements`) and can leave out the ramp shares via a street (`countFit.shares.excludeRampVia`), each with a reason that the fit report prints. The first is set for the 75, the second for Colby St.
- Calibration round 61: membership loop, `npm run data`, 20 seeds on both demands, and the keep rule against the 60 seeds of round 56.
- If the round fails the rule or the project lead declines it, the config and the demand go back to round 56's byte for byte.

## Impact

- Affected specs: `demand-model`.
- Affected code: `tools/lib/volunteer-count.ts`, `tools/lib/share-targets.ts`, `tools/build-demand.ts`, tests. The simulator does not change (fingerprint 3142ff3a8f8d129d7e2735334196b44f).
- Affected data: the demand config, the membership files, the shipped and cross-validation demand. If the round is adopted, the published proposals, results and redistribution files were computed on the old demand and need a rebuild, which is a separate decision.
- Affected docs: `data/calibration/rockridge.record.md`, `data/demand/README.md`.
