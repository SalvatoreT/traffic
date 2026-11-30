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

## 4. Checks

- [x] 4.1 Validation suite: the same seven cases fail; only j8 changes (0.494 to 0.486)
- [x] 4.2 `cargo test --workspace`, `npx vitest run`, `npx tsc --noEmit`
- [ ] 4.3 Archive (the lead, after merging the audit changes)
