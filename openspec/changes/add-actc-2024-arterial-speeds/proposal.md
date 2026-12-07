# Change: Add the Alameda CTC 2022 and 2024 arterial speeds to the assessment

## Why

The assessment compares simulated travel times on arterial segments with Alameda CTC monitoring speeds, but the newest observed year was 2018. The 2024 monitoring appendix [ACTC-LOS2024] gives INRIX speeds for spring 2022 and spring 2024 on the same segments and on more streets at the study area's edge: College Ave south of Miles Ave, Broadway north of College Ave, Claremont Ave and Ashby Ave. The project lead chose this source on 2026-12-07.

## What Changes

- Travel-time segments move from `travelTimes` in `data/calibration/<area>.targets.json` to a new file `data/calibration/<area>.travel-times.json`, which only the assessment reads.
- The six existing segments gain 2022 and 2024 speeds. Nine segments are added with 2022 and 2024 only: College Ave between Broadway and Miles Ave (both directions), Broadway between College Ave and the SR-24 ramps (both directions), Claremont Ave southbound between Ashby Ave and Telegraph Ave, and Ashby Ave between Telegraph Ave and College Ave and between College Ave and Domingo Ave (both directions).
- New reference [ACTC-LOS2024]; the assessment's table heading cites it.
- The published assessment is regenerated. Every number other than the travel-time table must come out the same.

## Impact

- Affected code: `tools/assess.ts`.
- Affected data and docs: `data/calibration/rockridge.travel-times.json` (new), `data/calibration/README.md`, `docs/references.md`, the published assessment (`data/calibration/rockridge.assessment.md`, `data/calibration/reports`, `public/data/rockridge.noise.json`).
- `data/calibration/rockridge.targets.json` is not changed in this change, so the membership evidence, the run manifests and the demand stay valid.
