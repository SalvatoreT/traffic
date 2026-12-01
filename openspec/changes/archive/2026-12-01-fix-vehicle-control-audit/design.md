## Context

An external audit of the simulator raised findings on vehicle control near nodes and on measured link times. The lead cloud session had a validator trace each finding and try candidate fixes in a scratch copy, then made the calls below (lead decisions, 2026-11-30). This change implements them as decided. Item labels C1 to C8 are the lead's; audit section numbers are in brackets.

## Decisions

C1. A lane head near the stop line may make forced changes [audit 1.5] (lead decision).
- `try_change` returned early for the head of any lane within `DECISION_HORIZON` (100 m). An unmarked pocket is open only at signals and can be entered only from 22 m before the line, so a lone head never entered it. Forced changes toward a fork band or a marked left lane were blocked for heads on blocks under 100 m, and `permission` and `begin_crossing` do not check the lane, so the turn was made from the wrong lane.
- The guard stays for discretionary changes. A head near the line keeps only candidates flagged forced, which include the pocket ([Kesting2007] bias for forced changes, an ASSUMPTION already in the spec).
- A former head that changes lanes resets `go`, `stop_t` and `wait_t` and leaves `awsc[node]`. Before, only a driver that became the head of its new lane was reset, and a registered driver could have stayed in the all-way-stop order of a lane it left.
- Initial placement mirrors `pick_lane`: the fork band first, then a marked left lane, then an active pocket for a left-turner within `POCKET_LEN` of the line while it holds fewer than `POCKET_VEH`, then the side given by `lane_hint`.

C2. A completed stop holds during the roll-up [audit 1.8] (lead decision).
- `rolling = queued && d < 8 && v < 3` turned false at 3 m/s, so `stop_t` reset and `permission` refused entry: a brake pulse from 3.2 to 1.2 m/s over about 0.75 s. The roll-up was meant to remove the second stop (record row AC and the baseline-calibration design), so the fix agrees with the existing spec and needs no delta.
- The latch applies only where the approach must stop: `stopped || (must_stop[l] && stop_t >= STOP_DWELL && d < 8)`. Verified that validation case b11 (right turn on red) does not move. `begin_crossing` resets the timer as before.
- In `priority_free` the distance past the stop line was `length.min(4 R_NODE).min(R_NODE)`, which is `length.min(R_NODE)`. The intended term is the remaining length past the stop line capped at `R_NODE`, `(length - stop_pos).min(R_NODE)`. Only links under 24 m differ.
- Refuted, no change: the audit's claim that `conflict_pos = -1.0` for a single-lane merge is a bug. The spec requirement "Merges onto a multilane exit keep a time gap only" covers it.

C3. The all-way-stop order skips a spillback-blocked driver [audit 1.14] (lead decision).
- The all-way-stop branch of `priority_free` returned before the skip of a lane head with `blocked_space && v < 0.2`, and it ignored `courtesy`, which the requirement "Yielding is bounded and ignores vehicles that cannot come" applies to all yielding. Both now apply inside the arrival-order loop.
- Stale registrations are not reachable: C1 removes a driver from the order when it changes lanes. The audit's suggested check of the lane front is unnecessary.

C4. A jammed movement keeps its cost (lead decision).
- With no vehicle making movement m in an epoch, `mv_ema[m]` drifted toward the link's cost, while links have a floor at the age of their waiting heads. Each epoch now takes, per movement, the largest `t - t_enter` among lane heads whose next movement is m. When nobody made m and that age exceeds `mv_ema[m]`, `mv_ema[m]` takes it (also when it was 0). The rule mirrors the link floor. The EMA weight `EMA_ALPHA` (an ASSUMPTION) is unchanged.

C5. Placed agents are mid-link starts (lead decision).
- `place_initial` left `mid_start` false, so a placed agent's partial first-link time entered `tt_sum` and `mv_tt_sum`. It now sets `mid_start: true`, as mid-block spawns do. No validation case moves (the cases do not place agents).

C6. The virtual stop-line leader applies only where drivers must stop [audit section 2, item 1] (lead decision, the audit's form).
- `lc_acc` gave every empty lane a standing leader at the stop line. With the changer's own -4 m/s^2 check, that blocked changes within about 25 m of the line at 10 m/s on green or at an uncontrolled node; a driver behind a standing car 22 m out braked to 5.1 m/s before changing, and changes at once with the fix.
- The virtual leader now applies on red or yellow, at a stop sign (`must_stop`), and at the entry to a traffic circle (a link into a circle node from a node that is not one). Elsewhere a missing leader means free road, so two empty lanes still give no incentive. The changer's safety check stays. The module doc of `lanechange.rs` states the new ASSUMPTION. No requirement text names the virtual leader, so there is no spec delta.

C7. IIDM above the desired speed [audit section 2, item 2]: not implemented.
- The proposed free-road term for v > v0, a_free = -b (1 - (v0/v)^(a delta / b)), is attributed to [Treiber2013] ch. 11, whose entry in `docs/references.md` marks that branch as not read. The lead's condition was to verify it from a primary source first. On 2026-11-30 a web-fetch subagent read traffic-simulation.de/info/info_IDM.html, the authors' `js/models.js` (IDM with `v<v0 ? a(1-(v/v0)^4) : a(1-v/v0)`, no IIDM) and the MovSim repository (no IIDM source in `core/.../acceleration`); the Springer chapter needs a login. None gives the branch, so `idm()` and the reference entry are unchanged.

C8. Full link cost from `From::Link` in mid-link reroutes [audit section 2, item 5, second half]: refuted (lead decision). The term is the same for every alternative, `path_cost` charges the same, and the switching band subtracts the elapsed time. No change.

## Validation

`cargo run --release -p traffic-sim --bin validate`, before (at 03815ff) and after. Only cases that moved are listed; values are single-seed unless the case says otherwise.

| Case | Before | After | Range | Verdict | Item |
| --- | --- | --- | --- | --- | --- |
| b4 | 814 | 842 | 758 to 1264 | pass | C1 |
| b12 | 846 | 804 | 646 to 1013 | pass | C1 |
| i2 | 444 | 437 | 414 to 553 | pass | C1 |
| j3 | 0.736 | 0.786 | 0.6 to 1.0 | pass | C1 |
| l1 | 676 | 700 | 292 to 683 | new fail | C1 692, C4 698, C6 700 |
| e1 | 695 | 741 | 635 to 1058 | pass | C2 |
| e2 | 320 | 330 | 378 to 631 | fail | C2 347, C4 330 |
| e4 | 566 | 596 | 406 to 677 | pass | C2 |
| e5 | 189 | 215 | 140 to 233 | pass | C2 207, C4 215 |
| e7 | 503 | 540 | 423 to 705 | pass | C2 |
| e8 | 152 | 161 | 123 to 204 | pass | C2 162, C4 161 |
| e9 | 54 | 58.5 | 34 to 56.5 | new fail | C2 |
| d1 | 467 | 476 | 400 to 550 | pass | C2 475, C3 476 |
| d2 | 7.72 s | 7.56 s | 3.9 to 9.6 | pass | C2, C3 |
| j7 | 0.756 | 0.682 | 0.6 to 1.0 | pass | C2, C3 |
| j8 | 0.494 | 0.471 | 0.6 to 1.0 | fail | C2, C3 |
| j9 | 0.235 | 0.250 | 0.6 to 1.0 | fail | C2, C3 |
| j10 | 0.990 | 0.932 | 0.7 to 1.0 | pass | C2, C3 |
| j11 | 0.834 | 0.805 | 0.7 to 1.0 | pass | C2, C3 |
| j12 | 0.603 | 0.707 | 0.7 to 1.0 | now passes | C2 |
| b9 | 821 | 822 | 620 to 1125 | pass | C1, C4 |
| f3 | 347 | 344 | 333 to 499 | pass | C4 |

Bands of b4, b9, b12, l1 and i2 depend on the simulated green share and move with it; `crates/sim/data/validation/cases.json` takes the new bounds.

The movements attributed to C4 come through the random sequence: in e2 the minor street has a single route, and seeds 2, 3 and 5 to 8 of e2 give the same value with and without C4.

### Deviations

- l1 (new): the shared-lane upper bound of [Fambro1991] assumes left-turners wait in the through lane. Once a left-turner at the head of the inner lane can enter the pocket, capacity above that bound is the expected direction. Recorded with relevance and follow-up; no constant was changed.
- e9 (new): the case runs seed 1 only. The mean of seeds 1 to 8 was already 62 veh/h before this change (ceiling 56.5; seed 1 gave 54) and is 64 after. C2 adds about 2 veh/h because queued drivers no longer lose the follow-up headway to a brake pulse.
- e2 (refreshed): 330 on seed 1; the mean of seeds 1 to 8 is 397 (inside 378 to 631) after this change and was 363 before. The old reason text gave 364, which no longer matched the suite (320).
- j8 (refreshed): 0.47.
- j12 (removed): passes at 0.707.

## Golden tests

- `car_only_metrics_match_pre_multimodal_golden`, corridor half, moved with C4: same 522 completed trips and 558 spawned; a few routes differ. meanTripTime 107.368 to 107.278 s, meanTripDelay 9.541 to 9.520 s, cut-through vehKm 197.35 to 197.59, shareAbove25mph 0.2178 to 0.2198, ttcConflicts 3 unchanged. The signal-cross half does not move.

## Risks

- l1 and e9 now fail their published ranges. Both are recorded with their mechanism; neither was tuned.
- C6 makes lane changes near a green or uncontrolled line more frequent. The changer's and the new follower's safety checks are unchanged.
- Published results, assessments and proposals were not rerun here.
