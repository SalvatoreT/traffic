# Change: Charge control delay once in the router, on round 56's inputs (round 60)

## Why

Round 59 turned on round 54's router option, which charges each signal's control delay once, and fitted the 2019 Broadway counts [CCA-Transport2020] in the same round. It failed the keep rule on seeds 1 to 10 and passed on seeds 11 to 20. Two changes went in together, so the record cannot say which one cost the held-out stations. On 2026-12-13 the project lead kept round 56 and asked for a round with the router option alone.

## What Changes

- The router option of round 59 (`Config::single_control_charge`, default `params::SINGLE_CONTROL_CHARGE` true) returns to the simulator, with the same code, validation bounds and fingerprint (487f070f15a4e67ea285b12191615018).
- The inputs stay round 56's byte for byte: the Broadway counts keep `"fit": false`, `local.deadEndFrontage` is unset, the `travelTimes` block stays and the split is round 56's.
- Calibration round 60: membership loop on the new router, `npm run data`, ten-seed assessments on seeds 1 to 10 and 11 to 20, and the keep rule against round 56.
- If the round fails, the simulator goes back to round 56's, as after round 59.

## Impact

- Affected specs: `traffic-simulation` (the option and how the control delay and the measured time combine).
- Affected code: `crates/sim/src/{params,model,eff,sim,sim/initial}.rs`, `crates/sim/src/bin/calibrate.rs`, tests, `crates/sim/data/validation/cases.json`.
- Affected data: the membership evidence, the shipped and cross-validation demand, the assessment and the noise file. A kept round changes the fingerprint, so every published proposal, result and redistribution file must be rebuilt before it can be published; that is a separate decision.
- Affected docs: `data/calibration/rockridge.record.md`.
