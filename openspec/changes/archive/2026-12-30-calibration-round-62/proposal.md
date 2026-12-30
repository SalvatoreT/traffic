# Change: Leave the doubtful PM count of 75 out of the fit (round 62)

## Why

The resident-provided count of February 25, 2025 reads 75 cars (PM) turning from Colby St southbound onto Claremont Ave toward College Ave. The three exits then add up to 218 for a block that carries 162. The project lead's notes list the figure as not readable, and the config was meant to give it a quarter of a movement's weight. The config entry left out the count's words "(College side)", so it never matched, and the published model (round 56) fits the 75 at full weight.

Round 61 corrected this together with two larger changes and was not adopted. The project lead asked on 2026-12-29 for a round with this correction alone.

## What Changes

- The demand config can leave a counted reading out of the fit (`volunteerCount.excludedMovements`) with a reason that the fit report prints. It is set for the 75.
- An entry of `excludedMovements` that matches no counted movement stops the build. One of `lowConfidenceMovements` is named in the fit report.
- Calibration round 62: membership loop, `npm run data`, 20 seeds on both demands, and the keep rule against the 60 seeds of round 56.
- If the round fails the rule or the project lead declines it, the config and the demand go back to round 56's byte for byte.

## Impact

- Affected specs: `demand-model`.
- Affected code: `tools/lib/volunteer-count.ts` and its tests. The simulator does not change (fingerprint 3142ff3a8f8d129d7e2735334196b44f).
- Affected data: the demand config, the membership files, the shipped and cross-validation demand. If the round is adopted, the published proposals, results and redistribution files were computed on the old demand and need a rebuild, which is a separate decision.
- Affected docs: `data/calibration/rockridge.record.md`, `data/demand/README.md`.
