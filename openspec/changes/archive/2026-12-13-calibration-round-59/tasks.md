## 1. Code and inputs

- [x] 1.1 Bring in the router option of round 54 (commits b737d1f and 2043975) without its docs
- [x] 1.2 Set `params::SINGLE_CONTROL_CHARGE` to true; Rust tests pass with the new default
- [x] 1.3 Put the Broadway counts back in the fit, set `local.deadEndFrontage`, remove the `travelTimes` block, `npm run data:split` (round 57's split)
- [x] 1.4 Release binaries and WASM; record the fingerprint; validation suite

## 2. Calibration round 59

- [x] 2.1 Loop dry run, then the membership loop (cap of eight passes)
- [x] 2.2 `npm run data`; ten-seed assessments on seeds 1 to 10 and 11 to 20
- [x] 2.3 Keep rule against round 56; record the round in `data/calibration/rockridge.record.md` with the ramp split and the Broadway stations
- [x] 2.4 Ask the project lead for the verdict before anything is published (not adopted, 2026-12-13)
- [x] 2.5 Not adopted: revert the sim changes (the fingerprint hashes every source, so the option cannot stay merged and off) and restore round 56's inputs; the demand rebuilds to round 56's hashes; restore the published assessment and noise file
- [x] 2.6 Docs, evidence, archive (the sim code is byte-identical to 6e4af3b, which passed the tests)
