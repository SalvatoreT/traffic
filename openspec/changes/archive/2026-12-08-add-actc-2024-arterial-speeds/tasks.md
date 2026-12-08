## 1. Data and code

- [x] 1.1 Read Appendix C and Appendix A of the 2024 Alameda CTC monitoring and the 2020 appendices; add [ACTC-LOS2024] to `docs/references.md`
- [x] 1.2 Map each candidate segment on the network and compare its path length with the published length
- [x] 1.3 Write `data/calibration/rockridge.travel-times.json` (15 segments) and point `tools/assess.ts` at it
- [x] 1.4 Update `data/calibration/README.md`

## 2. Assessment

- [x] 2.1 Rebuild the cross-validation demand and check its hash against the published one (cloud rebuild 924b3e8167b2, published 347ce759f34a: one PM station differs by 1 veh/h, so the published set is not refreshed on its own)
- [x] 2.2 Two-seed diagnostic (`--diagnostic --suffix actc-check`, PM and AM): the table lists all 15 segments with their observed years
- [x] 2.3 Round 57 (change add-cca-broadway-counts) was not adopted, so the round 56 assessment was republished with the table on 2026-12-07 (project lead), on this container's rebuild of the cross-validation demand (924b3e8167b2); then run the tests and archive
