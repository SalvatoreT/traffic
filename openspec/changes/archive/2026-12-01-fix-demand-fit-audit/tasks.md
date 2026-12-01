## 1. Static assignment and count fit

- [x] 1.1 E1: `legBearing` and movement class and circle arc from leg bearings in `buildGraph` (`tools/lib/assign.ts`); test `tools/assign-audit.test.ts`
- [x] 1.2 E2: `curbsOf` and pinned first and last links in `assignMsa`; test `tools/assign-audit.test.ts`; gate flags on three fixtures that model gate-to-gate choice
- [x] 1.3 E3: `rampRouteTally`, per-movement `splitByRamp`, tally through `fitPeriod` (`rampChoice`, `rampRoutes`) and `build-demand.ts`; tests in `tools/ramp-choice.test.ts`
- [x] 1.4 E4: guard cut floored at the lower bound (`fit-counts.ts`); `GATE_PRIOR_MIN_VEH` in `gatePriorStations`; tests `tools/fit-audit.test.ts`
- [x] 1.5 E5: `markTension` from the net pull (`HELD_PULL`), opposing share constraints and higher-weight stations within tolerance; test `tools/fit-audit.test.ts`
- [x] 1.6 E6: `simulated` table in `pooledMembership`, `pooledStations`, `poolStations`, `poolBlocks` and the membership file; `measuredShare` denominator; tests `tools/fit-audit.test.ts`
- [x] 1.7 E8: `ASSUMPTION(split)` ramp kind, `rampCounted` in the ramp K and the ramp stations; test `tools/ramp-k.test.ts`

## 2. Membership loop

- [x] 2.1 E7: `poolIterationStats`, `pooledShift`, `STOP_RATIO` 1.25, `passSeeds` in `tools/lib/membership-loop.ts`, the runner and the CLI; tests `tools/membership-loop.test.ts`

## 3. OSM importer

- [x] 3.1 E9: corner pick by boundary centroid (`derive-study-area.ts`)
- [x] 3.2 E9: `turn:lanes` only at true way ends; `;` tokens (`network.ts`)
- [x] 3.3 E9: `junction=roundabout` implies oneway (no Rockridge link affected)
- [x] 3.4 E9: directional stop on a shared node applies to the way that ends there
- [x] 3.5 E9: sorted periods in `signal-obs.ts`
- [x] 3.6 Importer run against the published network: ids and endpoints unchanged; `leftLanes` on links 1051 and 3898 changed; tests `tools/osm-importer-audit.test.ts`

## 4. Full round (laptop, not run here)

- [x] 4.1 (done in calibration round 56) `npm run data:pull`, then `npx tsx tools/import-osm.ts` to regenerate `public/data/rockridge.network.json` (two `leftLanes` values change)
- [x] 4.2 Rewrite `crates/sim/data/node-delays.json` (`tools/node-delays.ts`, built on the new turn classes) and remeasure the control delay file if the network hash invalidates it
- [x] 4.3 Run the membership loop for both views (new seeds per pass, new stop rule); it rewrites both membership files with the `simulated` tables and `data/demand/rockridge.stations.json` (ramp basis text)
- [x] 4.4 Rebuild the shipped and cross-validation demand (`npm run data`): `public/data/rockridge.demand.json`, `target/validation/rockridge.demand.json`, `data/demand/rockridge.fit.md`, `fit.cv.md` and their station tables
- [x] 4.5 Ten-seed assessment, `data:assumptions`, proposals, `data:redistribution`, `data:results`, `data:llms`, `data:previews`, `data:push`
- [x] 4.6 Record the round in `data/calibration/rockridge.record.md`
