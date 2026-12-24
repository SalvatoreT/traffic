# Change: Give cul-de-sacs the trip ends of the land along them, and refit with the Broadway counts (round 58)

## Why

Round 57 fitted the 2019 Broadway counts [CCA-Transport2020] and failed the keep rule. One cause the round found is Clifton Street east of Broadway: in the network it is a 210 m cul-de-sac, and no trip starts or ends on it, so the counted cars on its leg (45 entering and 68 leaving in the AM peak) cannot appear. Every census block near it is within 150 m of the Broadway junction but not of the cul-de-sac's closed end, so the spread rule loads the junction. A trip that starts at the junction never uses the street. The memo's site observation puts the campus's own peak-hour traffic at 14 AM and 10 PM trips, so most of the counted cars come from homes and other driveways along the street. The importer drops driveways and parking aisles (service roads), so the closed end is the only place the street can collect them. The project lead asked on 2026-12-12 for this fix and a new round with the Broadway counts back in the fit.

## What Changes

- New switch `local.deadEndFrontage` in the demand config. When it is set, the closed end of a residential cul-de-sac that no census block centroid reaches within `local.spreadRadiusM` also takes every block whose centroid lies within that radius of its street, in equal parts with the block's other nodes, on the block's own side of the study-area boundary. The fit report lists the nodes that take blocks. In this network 15 dead ends are beyond the radius of every centroid, all outside the study area, and 8 of them take at least one block.
- The Broadway counts return to the fit (the `"fit": false` of round 57 is removed).
- The unread `travelTimes` block leaves `data/calibration/rockridge.targets.json` before the loop, as planned in round 57.
- Calibration round 58: re-freeze the split, run the membership loop, rebuild the demand, validate and assess, and apply the keep rule against round 56.

## Impact

- Affected specs: `demand-model` (cul-de-sac trip ends).
- Affected code: `tools/lib/dead-ends.ts` (new), `tools/dead-ends.test.ts` (new), `tools/build-demand.ts`.
- Affected data: the demand config, the intersection count file, the targets file, the split manifest, the membership evidence, the shipped and cross-validation demand, and the assessment, if the round is kept.
- Affected docs: `data/demand/README.md`, `data/calibration/rockridge.record.md`.
