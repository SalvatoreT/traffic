# Change: Charge control delay once in the router, and refit with the Broadway counts (round 59)

## Why

Rounds 57 and 58 put the 2019 Broadway counts [CCA-Transport2020] into the fit, and both failed the keep rule. A diagnostic copy of the fit after round 58 found that the College Ave and Broadway Terrace approaches at Broadway stay short because the simulator sends trips from Broadway and Pleasant Valley Ave to SR-24 eastbound and SR-13 by way of 51st St and the Telegraph Ave on-ramp at 56th St (node 701). The count on that ramp (657 veh/h) and on 51st St westbound at Broadway (590) then pull the gates and the Broadway stations against each other.

A traced run of round 58's pass-0 demand on ten seeds showed why the router picks that route. The cars from the Broadway gates that join SR-24 eastbound split about evenly between the Telegraph ramp (186 an hour) and the Broadway ramp at Keith Ave (node 1320, 166), though the Telegraph route reaches the shared freeway link about 34 s later. The router charges each signal's control delay on top of a measured link time that already holds the signal wait, so a route with more signals is charged more than it takes: the Broadway route passes 10 signal approaches to the shared link, the Telegraph route 7. Round 54 wrote a router option that charges the delay once and tested it without refitting demand; it failed there. On round 58's demand it moves the cohort toward the faster route (141 via Telegraph Ave, 220 via Broadway) and the Broadway approach stations toward their counts.

The project lead chose on 2026-12-13 to run a full round with the option on and the Broadway counts back in the fit.

## What Changes

- The router option of round 54 (`Config::single_control_charge`, commits b737d1f and 2043975 of branch `calibration-round-54`) enters the simulator, and its default `params::SINGLE_CONTROL_CHARGE` is true. The simulator fingerprint changes.
- The inputs of round 58 return: the Broadway counts in the fit, `local.deadEndFrontage` set, no `travelTimes` block in the targets file, and round 57's split.
- Calibration round 59: membership loop on the new router, `npm run data`, validation, ten-seed assessments on seeds 1 to 10 and 11 to 20, and the keep rule against round 56.
- If the round fails, the inputs and the default go back to round 56's byte for byte, and the option stays in the code, off.

## Impact

- Affected specs: `traffic-simulation` (the option and how the control delay and the measured time combine).
- Affected code: `crates/sim/src/{params,model,eff,sim,sim/initial}.rs`, `crates/sim/src/bin/calibrate.rs`, tests.
- Affected data: the demand config, the count file, the targets file, the split, the membership evidence, the shipped and cross-validation demand, the assessment and the noise file. If the round is adopted, every published proposal, result and redistribution file carries the old fingerprint and must be rebuilt; that is a separate decision.
- Affected docs: `data/calibration/rockridge.record.md`, `data/demand/README.md`.
