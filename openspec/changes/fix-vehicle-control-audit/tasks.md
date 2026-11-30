## 1. Lane changes of a head near the stop line (C1)

- [x] 1.1 `lanechange.rs`: a head within `DECISION_HORIZON` keeps only forced and into-pocket candidates
- [x] 1.2 `lanechange.rs`: a former head that changes lanes resets `go`, `stop_t`, `wait_t` and leaves `awsc`
- [x] 1.3 `initial.rs`: placement mirrors `pick_lane` (fork band, marked lane, pocket within `POCKET_LEN` while below `POCKET_VEH`, `lane_hint` side)
- [x] 1.4 Tests: `lone_left_turner_at_the_head_enters_the_pocket`, `placed_left_turners_near_a_signal_use_the_pocket`

## 2. Stop held during roll-up (C2)

- [x] 2.1 `eval_head`: stop time keeps counting on a `must_stop` approach once `STOP_DWELL` is reached and the head is within 8 m
- [x] 2.2 `priority_free`: distance past the stop line is `(length - stop_pos).min(R_NODE)`
- [x] 2.3 Test: `queued_driver_rolls_up_to_a_stop_sign_without_a_second_stop`

## 3. All-way-stop order (C3)

- [x] 3.1 `priority_free`, all-way-stop branch: skip a spillback-blocked standing driver; apply `courtesy`
- [x] 3.2 Test: `all_way_stop_does_not_wait_for_a_head_with_no_room_to_leave`

## 4. Movement cost of a jammed turn (C4)

- [x] 4.1 `update_costs`: waiting-head age floor per movement
- [x] 4.2 Test hook `test_mv_ema`; test `a_jammed_turn_keeps_its_cost_while_through_traffic_flows`
- [x] 4.3 Golden `car_only_metrics_match_pre_multimodal_golden` (corridor) updated

## 5. Placed agents' first-link times (C5)

- [x] 5.1 `place_initial`: `mid_start: true`
- [x] 5.2 Test hook `test_tt_counts`; test `placed_agents_first_link_times_stay_out_of_the_measured_times`

## 6. Virtual stop-line leader (C6)

- [x] 6.1 `lc_acc`: virtual leader only where the approach must stop (`lc_must_stop`); module doc updated
- [x] 6.2 Test: `a_driver_changes_lanes_near_an_uncontrolled_node_without_braking`

## 7. IIDM above the desired speed (C7)

- [x] 7.1 Try to verify the free-road branch for v > v0 from a primary source: not verified, not implemented (`design.md`)

## 8. Validation and records

- [x] 8.1 Regenerate `data/calibration/validation.md` and `validation.json`
- [x] 8.2 `validation.deviations.json`: add `l1` and `e9`, remove `j12`, refresh the `e2` and `j8` figures
- [x] 8.3 `crates/sim/data/validation/cases.json`: bands that depend on the simulated green share
- [x] 8.4 `cargo test --workspace`, `npx vitest run`
