## Context

An outside audit (November 2026) listed faults in the pedestrian and bicycle code: sections 1.15 (stop-controlled crosswalks), 1.16 (node PET and crosswalk scoring) and section 2 item 5a (multilane passes of cyclists). A validator rebuilt the simulator with each proposed fix behind an environment flag and counters, and ran the Rockridge PM peak (seed 1, one hour) and the all-way stop validation cases. The project lead read those results and made the calls below in the audit triage of 2026-11-30 (items P1 to P3). This change lands the chosen fixes without the flags.

## Decisions

### P2a: Car-cyclist PET at the conflict point

Each node crossing logged for PET keeps the entry time, the crossing time, the user's length, its mode and its entry and exit speeds. For a car and a cyclist whose movements conflict, PET is the time from the first user's tail clearing the point where the paths cross to the second user's front reaching it, the PET definition in [FHWA-SSAM2008] and [Mahmud2017]. Each passage is timed along its crossing with the same terms `transit_blocks` uses to admit a vehicle:

- the point lies at `pos1 = conflict_pos(mv2, mv1)` along the earlier user's path and at `pos2 = conflict_pos(mv1, mv2)` (at least 0) along the later user's path. At a circle entry `pos2` is 0, as in `transit_blocks`;
- user 1 clears it at `t_in1 + (pos1 + tail1) * T1`, with `tail1 = length / movement length` (movement length at least 4 m), and user 2 reaches it at `t_in2 + pos2 * T2`;
- two movements onto the same exit (`conflict_pos < 0`) compare the times they leave the node (`pos = 1`, no tail), as the lead decided.

The pure function `conflict_pet` takes the larger of the two orders, so whichever user reaches the point first is the first user, and overlapping passages give 0. The lead's formula assumes user 1 passes first. Outside circles the junction model enforces that order. At a circle entry, a circulating vehicle whose tail will clear the entry more than `t_c - t_f / 2` from now does not hold the entering one, which then reaches the point first; the one-sided formula would score that pair 0 s.

Closing speed for the cyclist severity score [Lubbe2022] uses each user's speed at the conflict point, interpolated between its entry and exit speeds by the fraction of the path (ASSUMPTION: a crossing is modeled by its two end speeds only). The test of whether the car was moving (`PET_MOVING_V`) still uses its speed at node entry, since that test asks whether it had stopped for the other user.

Alternatives: keeping the node-exit time and only removing the clamp at 0 would give negative times for the common case and still not measure at the conflict point. Timing the point by distance needs a speed profile per movement that the junction model does not have; it times crossings as fractions of `t_total`.

### P2b: The crosswalk beyond an intersection is scored as the car leaves

`update_transit` calls `on_node_exit` when a car emerges onto its exit link. The pass of that link's crosswalk is scored then, at the exit speed after any cap for the room ahead. The crosswalk before the intersection is still scored at node entry, at the entry speed. No field is added to the crossing record: the crosswalk is the exit link's `link_xw_out`. When the pass ends, and so when a pedestrian stepping off afterwards is timed from, is P2e.

Alternative: scoring the far side at entry with the time shifted by `t_total`. A car held at its exit by a full lane leaves later than that, and the pedestrian-first order needs the real time.

### P2c: A held car is exposure only where it was held

`Veh::ped_held` holds the crosswalk that held the car (`ped::NONE_XW` for none) instead of a flag shared by every crosswalk it then drove over. `eval_head` records the crosswalk `ped_block` stopped it for (`ped_hold_xw`); the per-step extras record the nearest mid-block crosswalk that holds it. Either records only when none is recorded yet. The id is cleared when the car passes that crosswalk. At node entry it is kept only if it is the far-side crosswalk, and it is cleared at node exit. The comparison `x != NONE_UID` became `ped::NONE_XW` (both are `u32::MAX`).

### P2d: Safety output version 3

`SAFETY_VERSION` goes from 2 to 3 in `model.rs` and `src/types.ts`. The app does not read stored results of version 2 as current, and `docs/data-files.md` says what version 3 means.

The scoring change leaves car dynamics alone (P2e, which came later, does not). A 600 s PM-peak run of the published Rockridge data (seed 1, `parity` binary) before and after it gives identical vehicles, link statistics, intent links, trace and every metric outside the safety block. In that run the safety figures move as follows: pedestrian conflicts 77 to 192, cyclist conflicts 178 to 41, pedestrian encounters 2,776 to 1,671, cyclist encounters 1,129 to 881 (supported 573 to 333), mean vehicle speed at a pedestrian encounter 2.41 to 4.75 m/s. Close passes stay at 101.

### P2e: A vehicle is on a crosswalk until its tail clears it (follow-up)

With P2 in place, the 600 s run gave 192 pedestrian conflicts against 77 before, mostly at the crosswalk beyond an intersection. A waiting pedestrian could step off as soon as a car's front had left the intersection, with the rest of the car still on the crosswalk, and was timed from the car's front. The lead decided that a vehicle's pass of a crosswalk ends when its tail clears the crosswalk's far edge, and that this moment both frees the crosswalk for waiting pedestrians and starts the post-encroachment time of a pedestrian who steps off after the car. In [FHWA-SSAM2008] PET runs from the first user last occupying a position to the second arriving there ([Mahmud2017]).

- The network does not place crosswalks along the street. A crosswalk starts where a vehicle's front is scored as reaching it (the stop line for the crosswalk before an intersection, the node edge for the one beyond it, the crossing's position for a mid-block crossing) and runs `XW_DEPTH_M` = 3 m in the direction of travel (ASSUMPTION: no source read). The tail clears it once the front has gone `XW_DEPTH_M` plus the vehicle's length past that point.
- The tracking is exact in the model's own kinematics, with no estimate from the exit speed. Each vehicle keeps up to two crosswalks it is on and the distance its front still has to go. On a link that distance shrinks with the position update; in a node, with the fraction of the crossing time times the movement length, the terms `transit_extent` uses for the vehicle's body. A third crosswalk at once (very short blocks) clears the first one at that moment. A vehicle removed from the simulation leaves its crosswalks without ending a pass.
- Each crosswalk counts the vehicles on it (`Xw::on`; `check_invariants` checks the count against the vehicles). Nobody steps off while one is, at signals or elsewhere. Cyclists count for this, but only cars are scored, as before.
- The crosswalk before an intersection used to be held for the whole crossing of a vehicle that entered over it, and a pedestrian stepping off afterwards was timed from the car's front at the stop line. It is now held until the tail clears, and the time starts then. A vehicle bound to leave over a crosswalk still holds it for its whole crossing.
- Mid-block crossings follow the same rule. Before, a pedestrian could step off once a car's front had passed.
- A car that reaches a crosswalk after a pedestrian is scored as before, when its front reaches it, against the time the pedestrian cleared it. A pedestrian who steps off after a car is scored at the speed the car had when its front reached the crosswalk.
- `SAFETY_VERSION` stays 3: no result of version 3 has been published, and this change defines what version 3 means.

The rule moves pedestrians, so car dynamics change. The same 600 s run (seed 1, `parity`, the merged audit fixes with and without this follow-up):

| | before | after |
| --- | --- | --- |
| pedestrian conflicts | 196 | 304 |
| pedestrian encounters | 1,618 | 1,692 |
| mean vehicle speed at a pedestrian encounter (m/s) | 4.85 | 4.73 |
| mean pedestrian severity | 0.091 | 0.086 |
| mean pedestrian crossing delay (s) | 7.32 | 7.89 |
| cyclist conflicts | 49 | 49 |
| cyclist encounters (supported) | 859 (313) | 838 (318) |
| close passes | 226 | 200 |
| completed car trips | 3,924 | 3,919 |
| mean car trip time (s) | 306.3 | 305.6 |
| gridlock removals | 0 | 1 |

Pedestrian conflicts rose. Counted with temporary instrumentation, before the follow-up 153 of the 196 were pedestrians stepping off after a car at the crosswalk beyond an intersection, 37 at the crosswalk before one, 2 at mid-block crossings and 4 cars arriving after a pedestrian. After it the counts are 172, 120, 4 and 8. In 258 of the 304 the time is one step (0.25 s). A waiting pedestrian steps off in the first step the crosswalk is free, and the whole crosswalk is the conflict area, so a pedestrian who waited for a car is timed one step from whenever the crosswalk frees. Moving the gate and the start of the time to the tail together leaves that unchanged. At the crosswalk before an intersection the start of the time moved later, from the front at the stop line to the tail, so those conflicts rose.

Pedestrians waited 705 pedestrian-seconds only because a vehicle was on the crosswalk: 535 behind moving vehicles and 170 behind vehicles standing on it in a queue.

In the validation suite the same nine cases fail before and after (a3, e2, e3, l1, i2, j6, j8, j9, j12, with the signal timing change merged). The pedestrian cases move: j2 0.83 to 0.85, j3 0.76 to 0.77, j7 0.76 to 0.71, j8 0.49 to 0.47 and j9 0.23 to 0.25 of capacity. The j8 and j9 notes in `validation.deviations.json` carry the new values.

### P2f: A pedestrian and a car meet where the walk crosses the car's lane (follow-up)

After P2e, 258 of the 304 pedestrian conflicts had a post-encroachment time of one step, because the whole crosswalk was the conflict area and a pedestrian who waited for a car was timed from stepping off. The lead decided to time pedestrians and cars at the conflict point, as P2a does for cyclists: the point where the pedestrian's path crosses the car's lane ([Hayward1972], [Mahmud2017]). No start-up delay is added, since no source gives one, and the step-off gate stays as in P2e.

- Lane geometry (ASSUMPTION): the crossing is laid out lane by lane at `PED_LANE_W`, the width that already sets its length, with the lanes straight across it. At a node the reference curb is the one clockwise of the leg. Traffic keeps right, so from that curb come the lanes of the links leaving the node, curb lane first, then those of the links arriving, innermost first. At a mid-block crossing the reference is the right-hand curb of its first link, whose lanes come first. A left-turn pocket counts as the innermost lane. A car's pass records the offset of its lane's center from the reference curb, and a pedestrian's crossing records which curb it started from: at a node from the corners of its sidewalks, mid-block from its first link.
- The conflict point is where the pedestrian's path crosses the center of the car's lane. A pedestrian passes it `d / v` after stepping off, `d` being the offset from its own curb and `v` its walking speed. A car occupies it from its front reaching the crosswalk until its tail clears it (P2e). With the car first, the time runs from its tail clearing to the pedestrian reaching the point; with the pedestrian first, from the pedestrian passing the point to the car's front arriving. Passages that overlap give 0 (`ped_pet`).
- Every pair of a car and a pedestrian within `PET_ENCOUNTER_S` is scored, as P2a scores cyclists. Before, only the last car or the last pedestrian at a crosswalk was. A pair is scored once both passages are known: when the pedestrian steps off, for cars whose tail had cleared, or when a car's tail clears, for pedestrians who stepped off before. The gate keeps a step-off out of the time between a car's front arriving and its tail clearing. A car held for a pedestrian still counts as exposure when its front reaches the crosswalk, and its pairs with the pedestrians who stepped off before its tail cleared are not scored.
- This is scoring only. The 600 s run gives the same vehicles, link statistics, trace and every metric outside the safety block with and without P2f, and the validation cases, which measure capacities, keep their P2e values.

In the same run (seed 1, `parity`), from P2e to P2f: pedestrian conflicts 304 to 86, pedestrian encounters 1,692 to 1,471, mean vehicle speed at a pedestrian encounter 4.73 to 4.37 m/s, mean pedestrian severity 0.086 to 0.076. The cyclist figures and close passes do not change. Of the 86 conflicts, 27 have a time between 1.0 and 1.25 s and 59 between 1.25 and 1.5 s; none is under 1.0 s. In all 86 the car came first. 59 are at crosswalks beyond an intersection, 24 before one and 3 at mid-block crossings. 85 are pedestrians who stepped off behind a car in the lane beside their own curb (1.65 m out): one step plus 1.65 m at the walking speed is under 1.5 s for anyone faster than 1.32 m/s.

### P3: Multilane passes of cyclists

A car in the curb lane of a street with two or more lanes in its direction passes a cyclist in the next lane only when that lane is clear beside the cyclist. The check is the lane-change safety criterion of `lanechange` ([Kesting2007] eq. 4, with `LC_MIN_GAP_M`), applied with the driver's front level with the cyclist's front: room to the leader and the follower in that lane, and the follower not made to brake harder than `LC_B_SAFE`. It is made once, when the driver decides to pass (ASSUMPTION), like the oncoming-gap check on two-way streets. When the lane is not clear, the one-way rule applies: the driver passes within its lane if `lane width - car width - bike width` is at least `PASS_MIN_LATERAL_M`, and the pass is close when that room is under `CLOSE_PASS_CLEAR_M`. Otherwise it follows. [CVC21760] supports only the three-foot figure and is cited only for it.

The check is written in `modes.rs` with `idm` and the same constants. `lanechange.rs` is not shared because another audit change edits its leader rule, and here the follower's leader is always the passing car, so that rule does not apply.

With the default 3.3 m lane the room is 0.8 m, so a car always passes within its lane and the change only marks those passes close. Car dynamics change only on narrower lanes. In the 600 s run close passes rose from 101 to 210.

Alternative: the validator's overlap window (any car within 3 m of the cyclist in the next lane). The lead asked for the lane-change criterion, which also refuses a pass when a faster car is closing from behind.

The existing test `passing_is_free_when_the_link_has_two_lanes` put the car in lane 0, which never meets the cyclist, so the curb-lane branch had no test. It now runs both lanes.

### P1: Pedestrians at stop-controlled approaches (partial fix)

In `approach_gap_ok` (node crosswalks only) and in the check of turning cars about to leave over the crosswalk, a car does not make a waiting pedestrian wait when its approach must stop, it has neither completed its stop (`stop_t < STOP_DWELL`) nor been released (`go`), and it can still stop at the line (`v^2 / (2 PED_EMERGENCY_B) <= d + 0.5`). This is an ASSUMPTION: drivers obey the stop sign and pedestrians expect them to; no source on pedestrian gap acceptance at stop signs was read. The car then stops and is held while the pedestrian is on the crosswalk.

The validator measured mean pedestrian crossing delay 7.85 to 7.54 s on the Rockridge hour. In the 600 s run above it moved from 7.42 to 7.28 s. In the validation suite only j8 changes, from 0.494 to 0.486 of capacity.

Not adopted, as the lead decided:

- treating a standing car already released to go as an imminent threat. Pedestrians move before heads are evaluated, and a released car is held while anyone is on the crosswalk, so it changes nothing today;
- changing the 45 s limit on yielding to a waiting pedestrian. It never lapsed in the instrumented runs.

The audit attributed the j8 and j9 deviations to the gap check and the 45 s limit. The exemption leaves j9 unchanged and j8 almost so. The measured cause is that a car at the line is held while anyone is on the crosswalk, which spans the whole street: at 300 pedestrians/h that held cars for about 2,390 of 6,000 approach-seconds, against about 500 s of yielding to a waiting pedestrian. The yield rates for waiting pedestrians are those measured at uncontrolled crossings [OBrien2022], applied at stop signs too. The j8 and j9 notes in `validation.deviations.json` now say this. The deviations stay.

## Risks / Trade-offs

- Most remaining pedestrian conflicts are pedestrians who stepped off right behind a car in the lane beside their curb (P2f). A start-up time before stepping off would lengthen these times, but no source gives one, so none is modeled.
- The lane geometry of P2f ignores skewed legs, medians and parking lanes, and puts a left-turn pocket innermost.
- A queue standing over a crosswalk holds waiting pedestrians until it moves (170 of the 705 pedestrian-seconds above). The model has no lateral position on the crosswalk, so a pedestrian cannot walk around a standing car.
- Stored results of version 2 are not read as current until the results are recomputed.
- The validation record (`validation.md`, `validation.json`) is not regenerated here, so other audit changes merge cleanly. Its j8 value differs from a fresh run by 0.008.

## Decision record

The lead made the calls P1 (partial fix), P2 and P3 in the audit triage of 2026-11-30, from the validator's instrumented runs. Two details were settled while implementing them: PET takes the larger of the two orders (P2a, for circle entries), and the multilane check places the driver's front level with the cyclist's front (P3). The lead decided P2e on the same day, after measuring P2: a pass ends when the tail clears the crosswalk's far edge, for the step-off gate and for PET, on both sides of an intersection. The 3 m crosswalk depth, the cyclist gate and the mid-block crossings were settled while implementing it. The lead then kept them, and kept a queue standing over a crosswalk holding pedestrians; the depth stays an assumption, since `docs/references.md` has no source for a crosswalk's width. The lead decided P2f after measuring P2e: pedestrian and car are timed where the walk crosses the car's lane, with no start-up delay and the P2e gate. The lead accepted scoring every pair, as for cyclists, and made the point symmetric. A first version had timed a pedestrian ahead of a car until it left the lane, half a lane past the center: 89 conflicts, 3 of them with the car second.
