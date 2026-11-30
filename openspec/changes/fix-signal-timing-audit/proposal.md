## Why

An external audit of the simulator (2026-11) found four defects in signal timing. The project lead checked each finding and decided how to fix it (recorded in `design.md`):

1. Coordination of closely spaced signals re-planned every member on the group's longest cycle through the branch meant for a `signal_timing` request, which releases observed greens. MLK Jr Way & SR-24 ramps (observed 45 s AM and 50 s PM, greens of 29 s and 8 to 13 s [CHRCO-EIR2014]) ran a 75 s Webster plan. A requested cycle shorter than a neighbor's was overwritten the same way.
2. In an observed lead-lag (Shattuck Ave & 52nd St PM: eastbound 57.2 s, of which 27.6 s with westbound, in a 110 s cycle) the plan put a full 5 s clearance between the leading phase and the shared one. Eastbound got a yellow and all-red in the middle of its green, the cross street lost 5 s (37.8 s instead of 42.8 s), a cycle allowed up to four sneakers instead of two, and the crosswalk and the calibration report looked at the first phase only (report: modeled 30 s against 57 s observed).
3. The sneaker window was fixed at `YELLOW + ALL_RED` (5 s), so with an observed 4 s clearance a left-turner could still enter 4 to 5 s after its green ended, when the cross street already had green. A red sneaker also did not yield to a conflicting left turn on green.
4. The adaptive splits measured demand from the standing queue at the end of each 300 s window. The window is a whole number of 50, 60, 75, 100 and 150 s cycles, so each approach was sampled at the same point of its cycle every time: an approach on red at that moment counted its red queue as extra demand in every window. The clamp `q1.saturating_sub(q0)` also ignored a queue that cleared.

## What Changes

- A signal that runs an observed cycle and greens for the run's period joins no coordination group. An observation of the phasing alone still joins.
- Coordination never re-plans a signal whose cycle comes from a `signal_timing` request. Such a signal is left out of its group when its cycle is shorter than the group's longest; with equal requests (validation cases c1 and c2) the signals stay coordinated.
- A phase whose approaches all run in the next phase ends with no clearance interval. The leading approach of a lead-lag shows green for its whole observed green, and the cross street gets the rest of the cycle.
- A permissive left-turn counter resets only when the approach's green starts, so at most two sneakers clear per cycle.
- A crosswalk is never served in a phase that gives its crossed leg green, even when that leg's approach is in two phases.
- The calibration report gives an observed approach the greens of all the phases that hold it.
- The sneaker window is the clearance interval of the phase whose green the approach just lost (`SigPlan::clearance`, derived from the plan).
- A vehicle that enters on yellow or red yields to every conflicting movement from an approach that has green, left turns included.
- The adaptive measure samples each approach's overflow queue (the vehicles still standing when its green ends) and computes the window's demand as `max(0, crossings + r1 - r0) + r1`. It stays a workload measure, as in record step M.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `traffic-simulation`: coordination of closely spaced signals, lead-lag phasing, per-phase clearance, permissive left turns, crosswalk phases, and a new requirement for the measured demand of adaptive signals.

## Impact

- Code: `crates/sim/src/eff.rs` (`coordinate`, `coordination_groups`, `holds_observation`, `plan_with_observation`, `SigPlan::clearance`), `crates/sim/src/sim.rs` (`update_signals`, `adapt_signals_over`, `sneaker`, `priority_free`), `crates/sim/src/sim/ped.rs` (`ped_phase`), `crates/sim/src/bin/calibrate.rs` (`approach_green`).
- Tests: new cases in `crates/sim/src/tests/signals.rs`, the lead-lag test in `crates/sim/src/tests.rs`, a report test in `calibrate.rs`. `GOLDEN_CROSS` moves because of the new demand measure.
- Validation: the new demand measure changes the green shares of the saturated validation fixtures (b1 0.50 to 0.45, the equal split), so `crates/sim/data/validation/cases.json` gets new bounds for 16 cases. l1 and i2 now fail and join `data/calibration/validation.deviations.json` unreviewed, for the lead to review. `validation.md` and `validation.json` are left for regeneration after the audit changes are merged.
- Runs: the simulator fingerprint changes. Calibration figures and published results were computed with the old signal timing; whether to re-run them is the project lead's call. At MLK & SR-24 the on-ramp phase's green share falls from 52 of 75 s to the observed 29 of 45 s and 29 of 50 s, so this change alone is not expected to close the GEH 14.5 and 17.5 misses there.
