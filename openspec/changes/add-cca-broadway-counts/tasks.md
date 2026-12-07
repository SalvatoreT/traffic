## 1. Data and code

- [x] 1.1 Read Figure 3 and the count date in [CCA-Transport2020]; add the reference to `docs/references.md`
- [x] 1.2 Add the five intersections and the source record to `data/demand/rockridge.intersection-counts.json`
- [x] 1.3 Slip-reach rule in `tools/lib/intersection-counts.ts` with a test; check that the existing 14 intersections map to the same stations
- [x] 1.3a Count a shared link once when one source gives it the same volumes, with a test
- [x] 1.4 Write the StreetLight estimates to `data/demand/rockridge.intersection-estimates.json`
- [x] 1.5 `data/demand/README.md` section

## 2. Calibration round

- [ ] 2.1 `npm run data:split`
- [ ] 2.2 Membership loop (`npx tsx tools/membership-loop.ts`)
- [ ] 2.3 `npm run data`, `validate`
- [ ] 2.4 `npm run assess -- --publish --noise`; apply the keep rule and write the round in `data/calibration/rockridge.record.md`
- [ ] 2.5 Remove the unread `travelTimes` block from `data/calibration/rockridge.targets.json` in the same round
- [ ] 2.6 Push the data, run the tests, archive
