## Why

An external audit of the simulator found several faults in how vehicles are controlled near a node and how link times are measured. The lead session validated each finding (a validator traced it and ran candidate fixes in a scratch copy) and made the calls recorded in `design.md`.

- A lane head within 100 m of its stop line could not change lanes at all. A lone left-turner never entered an unmarked pocket, whose entrance lies 22 m before the line, and a head on a short block could not reach the lane its movement needs. Initial placement put left-turners in an unmarked pocket never and ignored fork bands.
- A queued driver at a stop sign lost its completed stop once it rolled past 3 m/s and braked briefly before the line (3.2 to 1.2 m/s over about 0.75 s).
- The all-way-stop arrival order waited for an earlier driver standing at the line with no room to leave. Other drivers waited for the 90 s fallback. The courtesy wait did not apply there either.
- A movement nobody made in an epoch drifted toward the link's time, so a turn with a blocked exit looked cheap while through traffic kept leaving the link.
- Agents placed before time zero were not marked as mid-link starts, so their partial first-link times entered the measured link and movement times.
- The lane-change model put a standing vehicle at the stop line of every empty lane. With the changer's own safety check, that blocked lane changes in the last 25 to 35 m even on green or at an uncontrolled node.

## What changes

- A head near the stop line takes forced and into-pocket lane changes. A former head that changes lanes takes its node decision afresh and leaves the all-way-stop order. Placement chooses lanes as a driver entering the link does.
- On a stop-controlled approach a completed stop holds while the driver rolls the last 8 m to the line. The distance past the stop line that a conflicting vehicle must still cover takes its intended form, the remaining link length capped at `R_NODE` (only links under 24 m change).
- The all-way-stop order skips a spillback-blocked driver and applies the courtesy wait.
- A movement nobody made costs at least the age of the oldest lane head waiting to make it.
- Placed agents are marked as mid-link starts.
- The virtual stop-line leader in the lane-change model applies only on red or yellow, at a stop sign and at a traffic circle entry.
- Not changed: the IIDM branch above the desired speed (audit section 2, item 2). The proposed formula could not be checked against a primary source (see `design.md`). Two findings were refuted: the single-lane merge conflict position and the full link cost in mid-link reroutes.

## Impact

- Capability `traffic-simulation`: five requirements gain text and scenarios.
- Code: `crates/sim/src/sim.rs`, `crates/sim/src/sim/lanechange.rs`, `crates/sim/src/sim/initial.rs`; tests in `crates/sim/src/tests/vehicle_control.rs`.
- Validation: the case values and verdicts that move are listed in `design.md`; `data/calibration/validation.deviations.json` and `crates/sim/data/validation/cases.json` are updated.
- One golden moves (`car_only_metrics_match_pre_multimodal_golden`, corridor half).
- Published results, assessments and proposals are not rerun here. The lead schedules that with the other audit changes.
