## 1. Reporting (D1)

- [x] 1.1 `tools/lib/derived-targets.ts`: `trainingStationsPath`
- [x] 1.2 `tools/build-demand.ts`: the training view writes `target/validation/<area>.stations.json`
- [x] 1.3 `tools/lib/assess.ts`, `tools/assess.ts`: `derivedTargetLines` scores the cross-validation column against the training target and prints both
- [x] 1.4 Test in `tools/derived-targets.test.ts`

## 2. Training through (D2)

- [x] 2.1 `tools/lib/volunteer-count.ts`: `withheldRoutes` in the count view; `tripEnds` midpoint estimate and share fallback; `a.in` not used for a withheld entry block
- [x] 2.2 Tests in `tools/volunteer-count.test.ts`

## 3. Assumed movements (D3)

- [x] 3.1 `tools/lib/assumed-movements.ts`: `sharesFrom`, `neutralIntent`, `prepareAssumedMovement`
- [x] 3.2 `tools/build-demand.ts`: use it; first link from the topology
- [x] 3.3 `data/demand/rockridge.config.json`: `sharesFrom` on the four Colby and Hillegass NB movements
- [x] 3.4 Tests in `tools/assumed-movements.test.ts`

## 4. Full round (lead, not run here)

- [x] 4.1 `npm run data:cv` and `npm run data`; the membership loop for both views (the config hash changed)
- [x] 4.2 Regenerate `public/data/rockridge.demand.json` (config hash in `build`), `target/validation/rockridge.demand.json`, the new `target/validation/rockridge.stations.json`, `data/demand/rockridge.fit.md`, `rockridge.fit.cv.md` and the per-period station reports, `data/demand/rockridge.station-membership-training.json`, `rockridge.through-membership.json`, then the assessment and `data:results`
- [x] 4.3 Check that the shipped demand flows are unchanged apart from the `build` header, and that `data/demand/rockridge.split.json` is untouched (round 56: the split is untouched; the shipped flows did change, because the simulator and the membership changed in the same round, so this check no longer isolates this change)
