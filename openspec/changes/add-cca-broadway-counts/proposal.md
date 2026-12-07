# Change: Add the 2019 Broadway turning counts from the CCA campus memo

## Why

The fit has no turning counts on Broadway between Broadway Terrace and 51st Street, where traffic from SR-24 and the hills enters the area. A Fehr & Peers memo in the City of Oakland case file for the California College of the Arts campus at 5212 Broadway [CCA-Transport2020] shows AM and PM peak-hour turning volumes at five Broadway intersections, counted on Tuesday, January 29, 2019. The project lead chose this source on 2026-12-07.

## What Changes

- Five intersections in `data/demand/rockridge.intersection-counts.json` under a new source `CCA-Transport2020`: Broadway with Broadway Terrace, Clifton Street, College Avenue, Coronado Avenue/Street, and 51st Street/Pleasant Valley Avenue. The project driveway in the figure is not used.
- At a split junction, a slip link belongs to a leg only when its far end reaches another leg of the same count (`keepReachingSlips` in `tools/lib/intersection-counts.ts`). A link two counts of one source share is one station when both give it the same volumes. The stations of the 14 intersections already in the file do not change.
- The memo's StreetLight estimates at five other intersections go in `data/demand/rockridge.intersection-estimates.json`, which no build step reads.
- A calibration round: re-freeze the split, run the membership loop, rebuild the demand, validate and assess, then apply the keep rule.

## Impact

- Affected specs: `demand-model` (slip links at split junctions; shared links counted once; model estimates kept out of the fit).
- Affected code: `tools/lib/intersection-counts.ts`, `tools/intersection-counts.test.ts`.
- Affected data: the intersection count file, the new estimates file, the split manifest, the membership evidence, the shipped and cross-validation demand, and the assessment, if the round is kept.
- Affected docs: `docs/references.md`, `data/demand/README.md`, `data/calibration/rockridge.record.md`.
