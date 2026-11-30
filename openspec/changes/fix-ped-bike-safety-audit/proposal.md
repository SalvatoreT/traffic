## Why

An outside audit of the simulator (November 2026) reported faults in how people walking and biking are simulated and scored. A validator reproduced each one on an instrumented Rockridge PM-peak run (seed 1), and the project lead decided what to change (`design.md`). Three findings stand:

- Car-cyclist post-encroachment time (PET) at a node was measured from the moment the first user left the whole node. The junction model lets the second user in once the first has cleared the point where their paths cross, so the second often entered before the first had left and its PET was clamped to 0 s. In the instrumented hour 981 of 3,782 car-cyclist encounters were clamped this way, 308 of them with a true PET of 1.5 s or more and the car moving.
- The crosswalk beyond an intersection was scored when the car entered the intersection, at its entry speed. A car that stopped for a pedestrian at one crosswalk counted as held at both crosswalks it drove over.
- On a street with two or more lanes in the driver's direction, a car in the curb lane always passed a cyclist as if the next lane were free. In the instrumented hour 809 of 1,476 such passes had a car in the next lane beside the cyclist.

A fourth finding is partly right. At stop-controlled approaches a waiting pedestrian treated every approaching car as a threat, including one that must stop and still can. The audit blamed the all-way stop capacity deviations (validation cases j8 and j9) on this and on the 45 s yield limit. The measurements do not support that, so only the pedestrian behavior changes and the deviation notes are rewritten to name the measured cause.

## What changes

- Car-cyclist PET at a node is taken at the conflict point: from the first user's tail clearing the point to the second user reaching it, each timed along its own crossing with the terms the junction model uses to admit vehicles. Movements onto the same exit compare the times they leave the node. Closing speed for the cyclist severity score uses both users' speeds at the conflict point.
- A car's pass of the crosswalk beyond an intersection is scored when the car leaves the intersection, at its exit speed, and a pedestrian stepping off afterwards is timed from then.
- A car held for a pedestrian records the crosswalk that held it and counts as exposure only there.
- The safety output's version goes from 2 to 3 in the simulator and the app, so stored results computed before this change are not read as current.
- A car in the curb lane passes a cyclist in the next lane only when that lane is clear beside the cyclist by the lane-change safety criterion. Otherwise it passes within its lane when the lane is wide enough, as on a one-way street, and the pass counts as close below three feet; in a narrower lane it follows the cyclist.
- At an approach that must stop, a pedestrian does not wait for a car that has neither completed its stop nor been released and can still stop at the line (ASSUMPTION).
- The j8 and j9 notes in `data/calibration/validation.deviations.json` name the measured cause.

## Out of scope

- The audit's change that would treat a standing car already released to go as an imminent threat to a waiting pedestrian. Pedestrians move before heads are evaluated, and a released car is held while anyone is on the crosswalk, so it changes nothing today.
- The 45 s limit on yielding to a waiting pedestrian. No yield lapsed at 45 s in the instrumented runs.
- The all-way stop capacity deviations themselves (cars held while anyone is on the whole-street crosswalk, uncontrolled-crossing yield rates at stop signs). They stay documented deviations.
- A pedestrian may step off just after a car leaves the intersection over the crosswalk, while its tail is still on it. That is pedestrian behavior and is not changed here.
- Recomputing published results, assessments or the validation record. The lead does that after merging the audit fixes.

## Capabilities

### Modified Capabilities

- `traffic-simulation`: requirements "Bicycles", "Pedestrians and crossings" and "Safety metrics for people walking and biking".

## Impact

- Code: `crates/sim/src/sim/modes.rs`, `crates/sim/src/sim/ped.rs`, `crates/sim/src/sim.rs` (call sites only), `crates/sim/src/model.rs` (`SAFETY_VERSION`), `src/types.ts` (`SAFETY_VERSION`).
- Data and docs: `data/calibration/validation.deviations.json`, `docs/data-files.md`.
- Results: stored results of safety version 2 are no longer read as current. Car dynamics are unchanged by the scoring part; the pedestrian rule at stop signs changes them slightly. Validation case j8 moves from 0.494 to 0.486, and no other case changes.
