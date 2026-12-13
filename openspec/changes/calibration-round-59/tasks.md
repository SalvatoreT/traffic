## 1. Code and inputs

- [x] 1.1 Bring in the router option of round 54 (commits b737d1f and 2043975) without its docs
- [x] 1.2 Set `params::SINGLE_CONTROL_CHARGE` to true; Rust tests pass with the new default
- [x] 1.3 Put the Broadway counts back in the fit, set `local.deadEndFrontage`, remove the `travelTimes` block, `npm run data:split` (round 57's split)
- [x] 1.4 Release binaries and WASM; record the fingerprint; validation suite

## 2. Calibration round 59

- [ ] 2.1 Loop dry run, then the membership loop (cap of eight passes)
- [ ] 2.2 `npm run data`; ten-seed assessments on seeds 1 to 10 and 11 to 20
- [ ] 2.3 Keep rule against round 56; record the round in `data/calibration/rockridge.record.md` with the ramp split and the Broadway stations
- [ ] 2.4 Ask the project lead for the verdict before anything is published
- [ ] 2.5 If not adopted: restore round 56's inputs and set the default back to false; check the demand hashes and restore the published assessment and noise file
- [ ] 2.6 Tests, docs, evidence, archive
