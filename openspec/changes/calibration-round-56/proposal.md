## Why

The external audit's fixes (changes fix-signal-timing-audit, fix-vehicle-control-audit, fix-ped-bike-safety-audit, fix-interventions-audit, fix-demand-fit-audit, fix-cv-holdout-audit) change the simulator, the static assignment, the count fit and the membership loop. Every published figure was computed on the old simulator and is now stale. Round 56 rebuilds the model and the published data on the fixed code.

## What Changes

- Re-measure node delays on the fixed simulator and write them if they changed.
- Re-import the network (two leftLanes changes outside the study area), rerun the membership loop for both views under the pooled stop rule, and rebuild the shipped and cross-validation demand.
- Regenerate the validation record, the calibration reports and the ten-seed assessment.
- Run a new proposal search (report method paired-t-4, safety version 3) and regenerate redistribution, results, assumptions, text pages and previews.
- Record the round in `data/calibration/rockridge.record.md`.

## Impact

- Data: `public/data/*`, `data/demand/*` fit reports and membership evidence, `data/calibration/*`, `data/proposals/*`, possibly `crates/sim/data/node-delays.json`.
- No spec requirement changes beyond those in the audit changes.
