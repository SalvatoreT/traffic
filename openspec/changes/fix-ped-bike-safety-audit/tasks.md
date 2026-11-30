## 1. Scoring at the conflict point and the crosswalks (P2)

- [x] 1.1 `LogEnt` keeps entry time, crossing time, length and entry and exit speeds; pure `conflict_pet` at the conflict point; closing speed from the speeds there
- [x] 1.2 Score the crosswalk beyond an intersection in `update_transit` when the car leaves (`on_node_exit`), at the exit speed, and set its last pass time there
- [x] 1.3 `ped_held` holds the id of the crosswalk that held the car; `ped::NONE_XW` replaces `NONE_UID` in the crosswalk checks
- [x] 1.4 `SAFETY_VERSION` 3 in `model.rs` and `src/types.ts`; `docs/data-files.md`; stored-results test reads version 3 and rejects 2
- [x] 1.5 Tests: `pet_is_taken_at_the_conflict_point`, `a_car_held_at_the_near_crosswalk_is_exposure_there_only`, `the_far_side_crosswalk_is_scored_when_the_car_leaves_the_node` (the two simulation tests fail on the code before the change)
- [x] 1.6 Car dynamics unchanged: `parity` on the published Rockridge data, PM peak, 600 s, seed 1, identical before and after outside the safety block

## 2. Multilane passes of cyclists (P3)

- [x] 2.1 `lane_clear_beside` (lane-change safety criterion with the driver level with the cyclist); otherwise the one-way rule
- [x] 2.2 `passing_is_free_when_the_link_has_two_lanes` runs the curb lane too; new test `a_curb_lane_car_passes_within_its_lane_when_the_next_lane_is_taken_beside_the_cyclist` (fails before the change)

## 3. Pedestrians at stop-controlled approaches (P1)

- [x] 3.1 `stops_first` in `approach_gap_ok` (node crosswalks) and in the turning-car check of `ped_gap_ok`
- [x] 3.2 Test `a_pedestrian_steps_off_ahead_of_a_car_that_must_stop_and_can` (fails before the change)
- [x] 3.3 Rewrite the j8 and j9 notes in `data/calibration/validation.deviations.json`

## 4. A vehicle is on a crosswalk until its tail clears it (P2e, follow-up)

- [x] 4.1 Each vehicle keeps the crosswalks it is on and the distance until its tail clears them (`XW_DEPTH_M`, ASSUMPTION), advanced along links and through nodes; `Xw::on` counts them and `check_invariants` checks the count
- [x] 4.2 Nobody steps off while a vehicle is on the crosswalk; a vehicle that entered a node over a crosswalk no longer holds it for its whole crossing
- [x] 4.3 The last pass time of a crosswalk is set when a car's tail clears it
- [x] 4.4 Tests `a_pedestrian_waits_for_the_tail_to_clear_the_far_side_crosswalk`, `a_pedestrian_steps_off_once_the_tail_clears_the_near_side_crosswalk`, `a_pedestrian_after_a_car_is_timed_from_its_tail_clearing_the_crosswalk` (all three fail when the pass ends at the front)
- [x] 4.5 The 600 s PM-peak run before and after, with the conflicts broken down by crosswalk (design.md, P2e)

## 5. Pedestrian and car timed at the car's lane (P2f, follow-up)

- [x] 5.1 `xw_lane_y` (offset of a lane's center from the crosswalk's reference curb) and `xw_from_ref` (the curb a pedestrian starts from); car passes and pedestrian crossings kept per crosswalk for `PET_ENCOUNTER_S`
- [x] 5.2 Pure `ped_pet`; every pair scored once, at the step-off or at the tail clearing; a held car is exposure only
- [x] 5.3 Tests `ped_pet_is_taken_where_the_walk_crosses_the_lane`, `pedestrians_after_a_car_are_timed_from_its_tail_to_where_they_reach_its_lane`, `a_car_after_a_pedestrian_is_timed_from_the_pedestrian_leaving_its_lane` (all three fail with the P2e timing); `the_far_side_crosswalk_is_scored_when_the_car_leaves_the_node` waits for the tail and has its pedestrian cross the car's lane last
- [x] 5.4 The 600 s run before and after, scoring only, with the conflicts broken down (design.md, P2f)

## 6. Checks

- [x] 6.1 Validation suite: the same seven cases fail; only j8 changes (0.494 to 0.486)
- [x] 6.2 `cargo test --workspace`, `npx vitest run`, `npx tsc --noEmit`
- [x] 6.3 Validation suite and tests again after P2e (the same nine cases fail; j2, j3, j7, j8 and j9 move; design.md, P2e)
- [x] 6.4 Tests again after P2f (`cargo test --workspace`; the validation cases keep their P2e values, since P2f only scores)
- [ ] 6.5 Archive (the lead, after merging the audit changes)
