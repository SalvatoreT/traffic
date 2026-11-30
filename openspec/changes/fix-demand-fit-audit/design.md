## Context

The lead session ("Gemini 4 Carbon audit issues") validated the audit findings on the demand builder and the OSM importer and made each call below; the user made E7 on 2026-11-30. This change implements those calls. Line references in the audit were approximate. The audit's extreme error figures (7,878,658,316% and 9,921%) come from `data/demand/rockridge.fit.cv.md`, not from the shipped `fit.md`.

## Decisions

### E1. Turn class and circle arc from leg bearings (lead)
- `ALink` gains `fromBearing` and `toBearing` from `network.json`. `legBearing` reproduces `Network::leg_bearing` (`crates/sim/src/model.rs`): the importer's bearing when present, else the chord from the node to the point 25 m along the geometry (`LEG_PROBE_M`).
- Movement class: hArr = heading(toBearing + 180 of the approach leg), hLeave = heading(fromBearing), d = hLeave - hArr, as `build_movements` in `topo.rs`. The cut-offs (2.6 and 0.52 rad) stay the simulator's ASSUMPTION.
- The traffic-circle arc uses the same two headings (`eff.rs`). The corner (Bezier) length keeps the local tangents, as the simulator does.
- Measured on Rockridge before the change: 109 of 13,178 movements classify differently, 23 flip U-turn legality, 28 of 518 circle arcs differ by more than 2 m.

### E2. Curb-pinned first and last blocks (lead)
- `curbsOf` applies the simulator's `assign_curbs` rule (`crates/sim/src/sim/curb.rs`; the rule is an ASSUMPTION there): for a car flow that is not gate to gate, take the noiseless route on `g.cost`; at each local end whose block has at least `MID_BLOCK_MIN_M` (20 m) between the stop and emerge positions, pin that end's link.
- `assignMsa` routes every draw from the pinned first link to the pinned last link (`costToLink`, `walkToLink`), through the flow's via where it can. If the pinned walk fails, the draw falls back on the earlier unpinned chain. The simulator's reverse-link alternative applies only to a reversed block in a scenario; the demand builder has none.
- About 56% of car volume is pinned in the simulator; in the static assignment 15.7% of that volume started or ended on a different block before this change.
- `assign` (the free method) is not changed; the shipped config uses `msa`.
- Three test fixtures that model gate-to-gate route choice on non-gate end nodes now mark those nodes as gates.

### E3. Ramp split per route (lead)
- `rampRouteTally` records, for each loaded route, the first off-ramp link and the link before it. A later ramp link on the same route is that ramp's continuation, as before. `fitPeriod` taps it on every load through the existing `onRoute` hook and returns the tally of the shipped load.
- `splitByRamp` makes one part per (feeder, ramp) movement, with shares from the route counts. The minimum share applies per movement. `divided` still counts flows over two ramps or more.
- No change is expected on Rockridge: only node 1721 has two feeders.

### E4. Guard cut floor and near-zero ceilings (lead)
- After the median rule, the guard cut scales free flows to `max(f x m, lo)`. The count wins a conflict with the guard (spec "Bounded factors and the median rule", "Capacity sanity guard").
- `gatePriorStations` skips a direction whose static total is below 0.05 veh/h (`GATE_PRIOR_MIN_VEH`, ASSUMPTION: a numerical floor).

### E5. Held stations from the net pull (lead)
- Every 10 iterations from iteration 20, the fit computes each flow's step with every term on it (counts, share constraints by numerator fraction, guard), after the bounds. A station is held when the sum of f x p x step over its flows moves it toward its target by at most 1% of its log error times its volume (`HELD_PULL` = 0.01, ASSUMPTION). Held stations stay in the update and in `conflicts` and leave the stopping test, as before.
- The conflict list names as opposing a share constraint whose pull on a shared flow, sign(nf x lrNum + (1 - nf) x lrCom), runs against the station, a station outside tolerance the other way, and a station within tolerance the other way when it outweighs the station.
- The earlier rule (opposing volume at least half the shortfall, non-ratio stations outside tolerance only) almost never marked a station far below its target as held.

### E6. Offered trips from the runs' own demand (lead)
- `pooledMembership` and `pooledStations` write `simulated`: for every car pair in the runs' demand, the demand-table volume summed over the runs. The hit-pairs-only rule for `trips` and `hits` stays.
- `measuredShare` takes the offered trips of every pair from `simulated`, less the pinned flows' share, when the file has it. A file without it keeps the earlier rule (`trips`, else the build's own volume times the runs). The earlier rule used the pre-fit volume v0 for pairs without a hit, which overstated the trips up to tenfold at a median fit factor of 0.10.
- The table is keyed by pair, like `trips`; flows of one pair (a plain flow and a pinned movement flow) are summed, and the pinned part is taken out as for `trips`.

### E7. Membership-loop stop rule (user decision, 2026-11-30)
- Pass k is compared through the pooled membership. The pool after pass k is the equal-weight mean of passes 0 to k (the 1/n average, [PowellSheffi1982]). Its shift is pool(0..k) - pool(0..k-1) = (pass k - pool(0..k-1)) / (k + 1), per station for flow and per pair for membership, with standard error sqrt(se_k^2 + se_pool^2) / (k + 1). The pool's standard error is sqrt(sum se_j^2) / k.
- The loop stops after pass k >= 1 when, in every view and period, the root mean square of the shift over stations divided by the root mean square of its standard error is at most 1.25, for flow and for membership. 1.25 is an ASSUMPTION: an upper confidence bound on a ratio whose expected value is about 1 when pass k is one more sample of the same distribution.
- Pass k runs seeds 10k + 1 to 10k + 10 (`passSeeds`: the base seeds shifted by k times their span). The combined standard error assumes the two samples are independent, which passes on the same seeds are not.

### E8. No model change (lead)
- One-sided weight-10 gate ceilings stay. Midday has no ceilings and the same 0.10 medians, so the ceilings do not cause the low factors. [Cascetta1984] is title-only in `docs/references.md`.
- Zero uncontrolled crossing delay stays (by construction).
- The 1/N split of a shared ramp row (`demand-ramps.ts`) is relabeled `ASSUMPTION(split)`. Every consumer that took `DATA` takes the new kind too (`rampCounted`), so no value changes. The station basis and the source text say "ASSUMPTION: equal split".

### E9. OSM importer (lead)
- Corner pick: distance to the centroid of the boundary ways' vertices, not to [0, 0] (the bbox center, outside the polygon).
- `turn:lanes` attaches only where the run end is the OSM way's own end, not a bbox or polygon cut.
- Lane tokens split on `;`; a lane is a left lane when every token is left, slight or sharp left, or reverse.
- `junction=roundabout` without a `oneway` tag is one-way. No Rockridge link changes: the two untagged ring ways (1353009987, 1455309108) collapse into their roundabout node before links are built.
- A `highway=stop` with `direction=forward|backward` on a node shared by several ways applies to the ways that end at the node in that direction (the minor street of a T). Where no way ends there, the earlier rule stays. The nodes named in the audit (1177, 1237, 1265) did not reproduce as wrong on the current extract, and no Rockridge link changes.
- Signal observations sort their periods before comparing.
- Numbering constraint: node and link ids referenced by config, split and stations must not move. The importer on the unmodified code reproduces the published `rockridge.network.json` byte for byte. After the fixes: 1,762 nodes and 4,411 links, no id or endpoint change. Only `leftLanes` changed, on two links outside the study area: link 1051 (Adeline Street, `reverse;left|||`, none to 1) and link 3898 (Tunnel Road, `left;slight_left|slight_left|through`, 1 to 2).

## Risks
- E2 moves part of the local car volume between first and last blocks, so station memberships and the fit's factors move. The full round measures the effect.
- E5's 1% threshold could mark a station that converges very slowly as held. Held stations stay in the update, so the fit keeps moving them until another stop holds.
- E7's 1.25 bound is not derived from a distribution. The calibration record shows the old rule firing only about half the time at an exact fixed point.
- Old membership files lack `simulated`; until the loop reruns, the build uses the earlier denominator.
