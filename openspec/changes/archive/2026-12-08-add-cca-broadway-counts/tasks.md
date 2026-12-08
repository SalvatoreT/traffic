## 1. Data and code

- [x] 1.1 Read Figure 3 and the count date in [CCA-Transport2020]; add the reference to `docs/references.md`
- [x] 1.2 Add the five intersections and the source record to `data/demand/rockridge.intersection-counts.json`
- [x] 1.3 Slip-reach rule in `tools/lib/intersection-counts.ts` with a test; check that the existing 14 intersections map to the same stations
- [x] 1.3a Count a shared link once when one source gives it the same volumes, with a test
- [x] 1.4 Write the StreetLight estimates to `data/demand/rockridge.intersection-estimates.json`
- [x] 1.5 `data/demand/README.md` section

## 2. Calibration round

- [x] 2.1 `npm run data:split`
- [x] 2.2 Membership loop (`npx tsx tools/membership-loop.ts`)
- [x] 2.3 `npm run data`, `validate`
- [x] 2.4 `npm run assess -- --publish --noise`; apply the keep rule and write the round in `data/calibration/rockridge.record.md` (fails; not adopted, design decision 8)
- [x] 2.4a Hold the source out of the fit (`"fit": false`, with a test), rebuild round 56 and check its hashes
- [x] 2.5 List the removal of the unread `travelTimes` block from `data/calibration/rockridge.targets.json` under the record's next steps: the loop's evidence hashes `targets.json`, so it goes before the next loop starts
- [x] 2.6 Run the tests and archive (no data to push: round 56 stays published)
