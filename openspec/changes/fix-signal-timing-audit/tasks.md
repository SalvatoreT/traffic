## 1. Tests first (run against the code before the change; each fails there)

- [x] 1.1 Test helpers: `test_signal`, `test_set_signal`, `test_shift_signal`, `test_adapt_flow`, `test_set_window`, `test_adapt_over` (`sim.rs`), `test_walk_phase` (`sim/ped.rs`)
- [x] 1.2 A1: observed timing next to an unobserved signal; requested 60 s next to a Webster neighbor; equal 90 s requests keep the offset
- [x] 1.3 A2: lead-lag phases back to back with 42.8 s for the cross street and one 57.2 s green interval a cycle; at most two late left turns a cycle; crosswalk over the leading leg; calibration report sums both phases
- [x] 1.4 A3: no left entry 4 to 5 s after a 4 s clearance; red sneaker waits for a conflicting left turn on green
- [x] 1.5 A4: overflow-queue arithmetic (clearing, growing, more cleared than crossed); measured demand independent of where the window meets the cycle

## 2. A1: coordination keeps observed and requested timing

- [x] 2.1 `holds_observation` and the exclusion of observed nodes from coordination groups
- [x] 2.2 Requested cycles never re-planned: leave out a requested-cycle node whose cycle is shorter than its group's, re-forming groups until none is
- [x] 2.3 Split `coordinate` into `coordination_groups` and the cycle and offset pass

## 3. A2: lead-lag

- [x] 3.1 Zero clearance after a phase whose links all run in the next phase (`plan_with_observation`)
- [x] 3.2 `update_signals`: best state per link over its phases; sneaker count reset on the transition into green
- [x] 3.3 `ped_phase`: every phase of the crossed leg counts as its own
- [x] 3.4 `calibrate`: `approach_green` sums the greens of all phases holding the approach

## 4. A3: sneaker window and late entrants

- [x] 4.1 `SigPlan::clearance`, `sig_clear` per link set in `update_signals`, `sneaker` compares against it
- [x] 4.2 `priority_free`: an entry on yellow or red scans every approach and yields to conflicting movements of approaches with green (signalized branch only; `yields` unchanged)

## 5. A4: overflow queue

- [x] 5.1 Sample `standing_queue` into `overflow[l]` when an approach leaves green; `win_r0` replaces `win_q0`
- [x] 5.2 `adapt_signals_over`: `max(0, crossings + r1 - r0) + r1` in signed arithmetic; ASSUMPTION label

## 6. Spec, goldens, checks

- [x] 6.1 Spec delta for `traffic-simulation`; `npx openspec validate fix-signal-timing-audit --strict --no-interactive`
- [x] 6.2 Update `GOLDEN_CROSS` with the reason
- [x] 6.3 Refresh the `cases.json` bounds that follow the green share; add l1 and i2 to `validation.deviations.json` unreviewed
- [x] 6.4 `cargo test --workspace` (the `validate` integration test included) and `npx vitest run`
- [ ] 6.5 Archive (the lead archives after merging all audit groups)
