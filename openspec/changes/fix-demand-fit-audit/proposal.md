## Why

An external audit of the demand builder found places where the static assignment, the count fit, the membership loop and the OSM importer differ from the simulator or from their own specs. The lead session validated the findings and made the calls recorded in `design.md`; the user decided the membership-loop stop rule on 2026-11-30. The audit's extreme error figures (7,878,658,316% and 9,921%) come from `data/demand/rockridge.fit.cv.md`, the cross-validation report, not from the shipped `fit.md`.

- The static assignment classifies a movement (through, left, right, U-turn) and measures the traffic-circle arc from the link geometry next to the node. The simulator uses the leg bearings the importer writes. On Rockridge, 109 of 13,178 movements get a different class, 23 of them flip U-turn legality, and 28 of 518 circle arcs differ by more than 2 m.
- The simulator pins a trip with a local end to the first and last blocks of its noiseless free-flow route (`assign_curbs`). The static assignment lets every perceived draw pick its own first and last link. About 56% of car volume is pinned in the simulator, and 15.7% of that volume starts or ends on another block in the static assignment.
- The ramp choice takes its shares and feeder links from the union of all sampled routes of a flow, so a via can name a feeder that no route takes into that ramp.
- The guard cut can push an uncounted flow far below its lower bound when counted flows alone fill a link. A gate-prior ceiling on a near-zero static total sets an unreachable target.
- The fit counts a station as held only when other stations outside tolerance oppose it. A station held by a share constraint or by a station within tolerance never counts as held, so the fit runs on without improving it.
- For pairs with no simulated hit, `measuredShare` takes the offered trips from this build's pre-fit volume. With a median fit factor of 0.10 that overstates the trips up to tenfold.
- The membership loop's stop rule compares raw pass-to-pass shifts at a ratio of 1 and reuses seeds 1 to 10 on every pass. The calibration record notes that the rule rarely holds.
- The shared-ramp 1/N split is labeled DATA.
- The OSM importer picks study-area corners by distance to the bbox center (outside the polygon), attaches `turn:lanes` at clipped way ends, ignores `;` in lane tokens, misses the implied oneway of `junction=roundabout`, applies a directional stop sign to every way through a shared node, and compares signal periods without sorting them.

## What changes

- The static assignment classifies movements and measures circle arcs from leg bearings, as `topo.rs` does; the corner length keeps the local tangents.
- Car flows with a local end are routed from their pinned first link to their pinned last link on every draw, by the simulator's rule.
- Ramp movements are tallied per sampled route; each via names the feeder that precedes the ramp on its own routes.
- The guard cut stops at the flow's lower bound. Gate-prior ceilings skip totals below 0.05 veh/h (ASSUMPTION).
- A station counts as held when the net step of its flows, all terms together, does not move it toward its target. Share constraints and higher-weight stations within tolerance are listed as opposing.
- The membership file carries every simulated car pair's offered volume, and `measuredShare` takes its denominator from it. Older files keep the earlier behavior.
- The loop's stop rule tests the shift of the pooled membership against an upper bound of 1.25 (ASSUMPTION), and pass k runs fresh seeds.
- The shared-ramp equal split is labeled ASSUMPTION; no value changes.
- The importer fixes above. Node and link numbering does not change on Rockridge.

## Impact

- Capabilities: `demand-model` (nine added requirements, one modified), `street-network` (five added requirements).
- Code: `tools/lib/assign.ts`, `ramp-choice.ts`, `fit-counts.ts`, `demand-fit.ts`, `demand-ramps.ts`, `through-membership.ts`, `membership-loop.ts`, `membership-loop-run.ts`, `network.ts`, `derive-study-area.ts`, `signal-obs.ts`; `tools/build-demand.ts`, `tools/membership-loop.ts`.
- No demand build ran in this change. The full round on the laptop regenerates the files listed in `tasks.md`, section 4.
