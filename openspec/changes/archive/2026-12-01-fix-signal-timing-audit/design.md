## Context

An external audit of the simulator (2026-11) reported defects in signal timing as items 1.2, 1.3, 1.6 and 1.7. The project lead validated them against the code and made the design calls for each (triage of 2026-11-30, group "Change A: signals", items A1 to A4). This change implements those calls. Where the lead's call and the audit's proposed fix differ, the lead's call is what is built. D1 departs from the lead's call for requested cycles and gives the reason; D3 and the A4 tests say how the call was read where it left a choice.

## Decisions

### D1 (A1, audit 1.2): coordination keeps observed and requested timing

Before: `Eff::coordinate` set the group's cycle to the longest member cycle and re-planned every other member with `plan_with_observation(.., Some(c))`. That is the branch for a `signal_timing` request: it keeps the observed phase structure but releases the observed greens and splits the cycle by flow ratio [Webster1958]. MLK Jr Way & SR-24 ramps (observed 45 s AM, 50 s PM, greens 29 s and 8 to 13 s [CHRCO-EIR2014]) ran a 75 s Webster plan.

Lead's call: a node with no `cycle_override` and an observation for the run's period with a green above 0 joins no group. A phasing-only observation (cycle 0, no greens) stays coordinated. A node with a requested cycle keeps it.

Built:

- `holds_observation(net, period, n, groups)` is true when the period's observation has an approach with a green above 0 whose links are in one of the plan's phases. This is the condition under which `plan_with_observation` fixes a green, so a node whose observed approaches are all closed (Webster plan) still coordinates. Such nodes are marked out before the groups are formed, so they neither join nor pass a path through them.
- A requested cycle is never re-planned by coordination. Departure from the lead's call: the lead said to exclude requested-cycle nodes from coordination altogether. Validation cases c1 and c2 (two signals 100 m apart) put both signals on a requested 90 s cycle, and round 32 (`archive/2026-11-22-calibration-round-32/design.md`, D4) credits coordination with raising them from 0.78 and 0.76 to 1.03 and 1.03. Excluding every requested cycle would drop that coordination and leave c2 at the 0.75 floor. The built rule keeps the lead's intent (a requested cycle stays as requested) and the existing coordination of equal requests: a requested-cycle node is left out of its group only when its cycle is shorter than the group's longest. The groups are re-formed without it, and this repeats until no requested cycle is shorter than its group's (each pass removes at least one node, so it ends). When the requested cycle is the longest, the other members take it, as before. [FHWA-STM2008] 6.2.2 quotes the MUTCD guidance that signals close together "should be coordinated unless operating on different cycle lengths", which matches leaving out a signal whose cycle cannot change.
- `coordinate` is split in two: `coordination_groups` builds the paths and the union-find groups for a given exclusion set, and `coordinate` runs the exclusion loop, the common cycle and the offsets as before.

The lead's note for the record: at MLK & SR-24 the model's green share for the on-ramp stream falls from 52 of 75 s to the observed 29 of 45 s and 29 of 50 s, so the GEH 14.5 and 17.5 misses there are not expected to close from this fix alone.

### D2 (A2, audit 1.3): a lead-lag has no change interval inside the leading green

Before: `own_phases` builds the lead-lag as phase 0 (eastbound alone, 57.2 - 27.6 = 29.6 s), phase 1 (westbound and eastbound, 27.6 s) and phase 2 (cross street), and `plan_with_observation` put a full clearance after every phase. Eastbound showed 3.5 s of yellow and 1.5 s of all-red between phases 0 and 1, the cross street got 37.8 s instead of 42.8 s, the per-tick sneaker reset allowed up to four sneakers a cycle, and `ped_phase` and the calibration report used the first phase holding a link.

Lead's call (the audit's variant): after the clearance range check, `clearance[i] = 0` when every link of phase `i` also runs in phase `i + 1` (wrapping). Rationale, as the lead gave it: the observed lead portion (29.6 s) already contains the leading left arrow's change interval, during which the through movement stays green; the lagging approach starts when it ends. Both observed greens are kept exactly. At Shattuck Ave & 52nd St PM eastbound shows green for 57.2 s, westbound 27.6 s, and the cross street gets 110 - 57.2 - 2 x 5 = 42.8 s.

Built:

- `plan_with_observation` zeroes the clearance as above before it sums the lost time, so the budget check, the issue messages and the requested-cycle branch use it too. The range check still applies to the declared clearances.
- `update_signals` now takes, for each approach link, the best state over the phases that hold it (as before) and resets the sneaker count only when the approach turns green from another state. With the mid-green change interval gone the old per-tick reset changed nothing, but the reset on the transition states the rule.
- `ped_phase` collects every phase that holds a link of the crossed leg into `own`, so a crosswalk is never served in a phase that gives its crossed approach green. Without this, at a T junction where the leading approach's partner is on the next leg clockwise, the crosswalk over the leading leg was served in the shared phase.
- `calibrate`'s `observedSignals[].approaches[].modeledGreenS` is the sum of the greens of all phases holding one of the approach's links (`approach_green`). With no clearance between the two phases that is the approach's whole green (57.2 s, not 29.6 s).

### D3 (A3, audit 1.6): sneakers use their own phase's clearance and yield to green

Before: `sneaker` admitted left-turners while `sig_since < YELLOW + ALL_RED` (5 s). Where an observation gives a 4 s clearance (MLK & SR-24), a left-turner could start 4 to 5 s after its green ended, when the cross street had green. And `yields` (`left && other != left` at a signal) let a red sneaker cut across a conflicting left turn on green.

Lead's call: derive `SigPlan::clearance(ph)` as `(start(ph + 1) - start(ph) - green(ph)).rem_euclid(cycle)` with no change to the plan struct; store it per link as `sig_clear[l]`; compare `sig_since[l] >= sig_clear[l]` in `sneaker`. An entry on yellow or red (`sig_state[l] >= 2`) yields to every conflicting movement from an approach that has green, left turns included, handled in `priority_free` like the right turn on red: scan every approach of the node, yield without the `yields` test, keep the permissive-left critical gap. `yields` stays as it is because it feeds the precomputed `yield_approaches`.

Built:

- `SigPlan::clearance` as stated. A value within 1 ms of a whole cycle is read as 0, so a zero clearance after the last phase cannot come out as a full cycle through rounding.
- `update_signals` sets `sig_clear[l]` from the same phase it takes `sig_since[l]` from: the phase whose green ended last, or the green phase while green. That is the clearance after the green the approach most recently lost, which is what "stored when the link leaves green" asks for.
- In `priority_free` the flag is computed from the movement's own approach (`late = Signal && sig_state[a] >= 2`), so `permission` and `conflict_free` keep their signatures. The edit is three lines in the signalized part, away from the all-way-stop branch that another change edits. "An approach that has green" is read literally: a late entrant yields unconditionally to conflicting movements of approaches showing green. Toward an approach on yellow it keeps the ordinary rule (cars that will stop are ignored, others are yielded to as `yields` says), so a car that cannot stop for the yellow and an opposing left-turner on the same yellow do not both wait for each other. Red approaches are skipped as before.
- In a regular four-leg cross no two left turns conflict in the corner-path geometry of `topo` (opposing lefts are exempt and adjacent lefts only touch), so the unconditional yield matters at skewed and multi-leg junctions, where left turns can cross or merge onto one exit. The test uses a five-leg junction where two left turns merge onto the same exit.

### D4 (A4, audit 1.7): adaptive demand from the overflow queue

Before: `arrivals = win_exit + q1.saturating_sub(q0) + q1`, with `q0`, `q1` the standing queue at the window's ends. Two defects, as the lead put it: the clamp (a discharging queue adds 0 instead of a negative change, so it over-counts), and the sampling point. The 300 s window is a whole number of 50, 60, 75, 100 and 150 s cycles, so each approach is sampled at the same point of its cycle every window. An approach on red at that moment adds its red queue to every window, a constant bias the smoothing does not remove.

Lead's call: keep the measure a workload (arrivals plus residual), as record step M and `archive/2026-11-13-baseline-calibration/design.md` (D6) state; do not adopt the audit's pure conservation formula. Sample the overflow queue, the residual queue at the end of the approach's green ([Webster1958]'s overflow concept), per link in `update_signals` on the transition out of green, with `standing_queue` (spill-back hops included); keep the window's first and last values; `arrivals = max(0, win_exit + r1 - r0) + r1` in signed arithmetic.

Built:

- `overflow[l]` is the latest sample. `win_r0[l]` is the sample that was latest when the window began, carried over from the previous window at each adaptation. Taking the first value as the last sample before the window (rather than the first sample inside it) makes consecutive windows chain: over many windows the `r1 - r0` terms add up to the change of the overflow queue between the first and last samples, so the summed arrivals match the crossings.
- An approach whose green does not end in a window (none in this model: cycles are 30 to 180 s and windows 300 s) keeps its last sample, so `r1 = r0`.
- Citation: `docs/references.md` has no entry that states the overflow-queue term. Its [Webster1958] entry covers the cycle formula and uniform delay; the random-delay term from memory is marked unchecked, and Webster's original is unread. So the sampling choice is labeled ASSUMPTION in code and spec, with [Webster1958] as the method the measure feeds. No reference entry was added.

## Tests

Each test was run against the code before the change and failed there; all pass after it.

- `tests/signals.rs::a_closely_spaced_neighbor_does_not_overwrite_an_observed_timing` (A1): observed 50 s with 29 and 13 s greens and 4 s clearance, 90 m from an unobserved signal; the cycle and greens hold at start-up and after adaptation. Before: 75 s at start-up.
- `tests/signals.rs::a_closely_spaced_neighbor_does_not_overwrite_a_requested_cycle` (A1): a 60 s request next to a Webster neighbor holds; two 90 s requests keep the travel-time offset, which coordination off does not give. Before: the 60 s request became the neighbor's cycle.
- `tests.rs::observed_lead_lag_gives_the_leading_approach_both_phases`, extended (A2): phases start back to back, the cross street has 42.8 s, and in 330 s the west approach has three green intervals of 57.2 s (within one step). Before: the phases were 5 s apart.
- `tests/signals.rs::a_lead_lag_approach_gets_at_most_two_late_left_turns_a_cycle` (A2): heavy opposing flow, 11 cycles; at most two left turns on yellow or red per cycle. Before: up to 4.
- `tests/signals.rs::a_crosswalk_is_not_served_in_a_phase_of_the_crossed_approach` (A2): T junction lead-lag; the crosswalk over the leading leg is not served in the shared phase. Before: it was.
- `calibrate.rs::a_lead_lag_approach_reports_the_green_of_both_its_phases` (A2): 57.2 s, not 29.6 s.
- `tests/signals.rs::a_left_turner_uses_only_the_clearance_of_its_own_phase` (A3): 4 s clearance; the left-turner may go on yellow and may not 4.25 to 4.75 s after green. Before: it went at 4.25 s.
- `tests/signals.rs::a_late_left_turner_yields_to_a_conflicting_left_turn_on_green` (A3): five-leg junction, two left turns onto one exit; the red sneaker goes with nothing coming and waits for the left turn on green. Before: it went.
- `tests/signals.rs::the_measured_demand_counts_the_overflow_queue_with_its_sign` (A4): 30 crossings with the overflow queue 20 to 0 measure 10; 0 to 20 measure 70; 5 crossings with 20 to 0 measure 0. Before: the first case measured 30.
- `tests/signals.rs::the_measured_demand_does_not_depend_on_where_the_window_meets_the_cycle` (A4): 75 s two-phase plan, 500 veh/h on one approach of each phase, two runs half a cycle apart; each approach's mean measured demand over windows 3 to 12 agrees between the runs and with its stop-line rate within 5%. Before: 586.8 against 495.6 veh/h on one approach and 541.2 against 615.6 on the other. After: 490.8 and 488.4, 538.8 and 530.4, equal to the stop-line rates. The two approaches differ from each other by about 10%, and their stop-line rates differ as much: Poisson arrivals at 500 veh/h vary that much over 50 minutes. So the test compares each approach with itself and with its own stop-line count, where the lead's brief compared the two approaches with each other.

Golden value moved: `GOLDEN_CROSS` (`car_only_metrics_match_pre_multimodal_golden`), from the demand measure alone (checked by running the new code with the old measure, which reproduces the old value). Same 551 trips completed; mean trip delay 15.640 to 15.981 s, arterial mean speed 8.414 to 8.226 m/s, TTC conflicts 7 to 8.

## Validation suite

With D1 to D3 and the old demand measure, all 74 validation cases give the values in `data/calibration/validation.json` bit for bit: the suite's signals are Webster plans with 5 s clearances, no observed timing, no lead-lag and no conflicting left turns. All the movement comes from D4. The b, p, i2 and l1 cases run saturated approaches on a requested 100 s cycle with adaptive splits and judge the result against s x green share, so their bounds follow the green share the splits give. Under the old measure each approach was sampled at the same point of the 100 s cycle every window, and the west approach got a share of 0.50 against 0.40 for the cross street in b1 and b2, where both phases are offered the same flow per lane. Now it gets 0.45, the equal split of 90 s of green, which is what the aliasing fix should give there. Other shares: p1 0.39 to 0.44, b13 0.30 to 0.34, l1 0.49 to 0.44, i2 0.28 to 0.33.

- `crates/sim/data/validation/cases.json`: the bounds of b1 to b9, b12, b13, p1 to p3, l1 and i2 are refreshed to the new green shares; sources and units are unchanged (as in `archive/2026-11-18-repair-permissive-left-and-gate-fork`).
- 65 of 74 cases pass (67 before). The two new failures are added to `data/calibration/validation.deviations.json` as not reviewed, for the lead to review: l1 (596 veh/h per lane against 221 to 579; its band's permitted-left term falls faster than the green share) and i2 (473 against 498 to 664; the single-lane ramp likely cannot keep both lanes of the 100 m flare saturated over the longer green, inferred and not traced).
- c2, c4, c5, c6 and j1 to j5 move within their ranges (c2 1.032 to 1.022, so the coordination of equal requested cycles holds). j6, a reviewed deviation, moves from 0.62 to 0.65, still below its 0.70 floor.
- `data/calibration/validation.md` and `validation.json` are not regenerated here: the other audit changes move the simulator too, so they are best written once after the merge.

## Risks and consequences

- The simulator fingerprint changes. The Rockridge calibration figures, validation results and published proposal results were computed with the old timing. Re-running them is outside this change and is the lead's call.
- Signals with observed timing no longer get coordination offsets: their offset is the default per-node offset. The observed sheets give no offsets, so nothing observed is lost.
- A signal retimed to a cycle shorter than a neighbor's now runs its requested cycle uncoordinated, where before it took the neighbor's cycle. With an equal or the longest request the group behaves as before.
