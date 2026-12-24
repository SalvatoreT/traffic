## 1. Code and data

- [x] 1.1 `tools/lib/dead-ends.ts` with tests (`tools/dead-ends.test.ts`); wire it into the local loading of `tools/build-demand.ts` behind `local.deadEndFrontage`, with a fit-report note
- [x] 1.2 Set `local.deadEndFrontage` in `data/demand/rockridge.config.json` with its ASSUMPTION note
- [x] 1.3 Put the Broadway counts back in the fit (remove `"fit": false` from `CCA-Transport2020`)
- [x] 1.4 Remove the unread `travelTimes` block from `data/calibration/rockridge.targets.json`

## 2. Calibration round 58

- [x] 2.1 `npm run data:split` (same groups and file as round 57) and a loop dry run (same as round 57)
- [x] 2.2 Membership loop, cap of eight passes; check that the Clifton leg stations get simulated pairs
- [x] 2.3 `npm run data`, `validate`
- [x] 2.4 Keep rule against round 56 on seeds 1 to 10 and 11 to 20; write the round in `data/calibration/rockridge.record.md`
- [x] 2.5 Ask the project lead before publishing (not adopted, 2026-12-12)
- [x] 2.6 Restore round 56's inputs (config, targets, split, membership, `"fit": false`) and check the demand hashes; restore the published assessment and noise file
- [x] 2.7 Tests, `data/demand/README.md`, evidence, and archive
