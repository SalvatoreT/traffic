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

`update_transit` calls `on_node_exit` when a car emerges onto its exit link. The pass of that link's crosswalk is scored then, at the exit speed after any cap for the room ahead, and the crosswalk's last pass time is set then, so a pedestrian stepping off afterwards is timed from the car's exit. The crosswalk before the intersection is still scored at node entry, at the entry speed. No field is added to the crossing record: the crosswalk is the exit link's `link_xw_out`.

Alternative: scoring the far side at entry with the time shifted by `t_total`. A car held at its exit by a full lane leaves later than that, and the pedestrian-first order needs the real time.

### P2c: A held car is exposure only where it was held

`Veh::ped_held` holds the crosswalk that held the car (`ped::NONE_XW` for none) instead of a flag shared by every crosswalk it then drove over. `eval_head` records the crosswalk `ped_block` stopped it for (`ped_hold_xw`); the per-step extras record the nearest mid-block crosswalk that holds it. Either records only when none is recorded yet. The id is cleared when the car passes that crosswalk. At node entry it is kept only if it is the far-side crosswalk, and it is cleared at node exit. The comparison `x != NONE_UID` became `ped::NONE_XW` (both are `u32::MAX`).

### P2d: Safety output version 3

`SAFETY_VERSION` goes from 2 to 3 in `model.rs` and `src/types.ts`. The app does not read stored results of version 2 as current, and `docs/data-files.md` says what version 3 means.

The scoring change leaves car dynamics alone. A 600 s PM-peak run of the published Rockridge data (seed 1, `parity` binary) before and after it gives identical vehicles, link statistics, intent links, trace and every metric outside the safety block. In that run the safety figures move as follows: pedestrian conflicts 77 to 192, cyclist conflicts 178 to 41, pedestrian encounters 2,776 to 1,671, cyclist encounters 1,129 to 881 (supported 573 to 333), mean vehicle speed at a pedestrian encounter 2.41 to 4.75 m/s. Close passes stay at 101.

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

- Pedestrian conflicts rise, mostly at the crosswalk beyond an intersection. A pedestrian may step off as soon as the car has left the intersection, and PET counts from the car's front reaching the crosswalk, so the time is if anything too long by the car's length over its speed. Whether pedestrians should wait for the tail is a behavior question for a later change.
- Stored results of version 2 are not read as current until the results are recomputed.
- The validation record (`validation.md`, `validation.json`) is not regenerated here, so other audit changes merge cleanly. Its j8 value differs from a fresh run by 0.008.

## Decision record

The lead made the calls P1 (partial fix), P2 and P3 in the audit triage of 2026-11-30, from the validator's instrumented runs. Two details were settled while implementing them: PET takes the larger of the two orders (P2a, for circle entries), and the multilane check places the driver's front level with the cyclist's front (P3).
