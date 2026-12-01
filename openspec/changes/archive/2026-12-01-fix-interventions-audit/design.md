## Context

The lead validated the audit's findings and made the calls below; they are recorded here as the user-side decisions for this change. Where the audit proposed something larger, the lead chose the smaller fix.

## Decisions

- F1, local access on a filtered block. `Eff::link_filtered` marks a link and its reverse when a `modal_filter` names the link (not for `one_way`). `Simulation::live_curbs` drops a flow's first or last curb block when both directions are filtered, and is applied where flow curbs become trip curbs, in the initial load and in the load estimator. The trip then uses the block's end junction, the same fallback gates and blocks under 20 m already have. ASSUMPTION: a filtered block keeps no address of its own. The audit's `mid_filter_pos` (an address on each side of the filter) was not adopted: it needs new geometry for little gain.
- F2, blocks sealed at both ends. `check_access_for` now also computes, per in-study car block, whether any link is reachable from a gate and any link reaches one. A block fails when it stays open but is neither. Blocks whose links are all closed are exempt, since their end nodes are covered by the node check. Motorway blocks are skipped. The baseline's stranded blocks are stored next to the baseline's stranded nodes and subtracted. Run over the published proposals, no package is newly rejected.
- F3, label. `itemLabel` maps the decoded intervention index through `changeAt`, which already knows a ban set holds several bans.
- F4, humps. The reverse link's hump sits at `len_r * (1 - p / len_l)`. On Rockridge the two lengths are equal, so nothing moves. `#v1` hump positions are simulation meters (`link.length`), the unit the simulator uses. Geometry is drawn in polyline meters, so `decode.rs` and `hash.ts` multiply by `link.length / polyline length` on decode and use `pointAtLinkMeters` on encode; `humpPosition` and `blockBar` convert the other way. Old `sh,` items on links whose drawn length differs from their simulated length shift slightly. No published proposal contains a hump.
- F5, frame epoch. `frame` messages carry the worker's restart count like `stats` and `progress`. The client drops a frame whose epoch differs from its own, except while a restart is held.
- F6. `redistribution.ts` imports `REPORT_METHOD`. The audit's other claims about `displacement()` edge cases were checked and refuted; no change.
- F7. `analyze` starts every trip from `link_from[trail[0]]`: the node set, the shortest path and the free-flow reference. The audit named the first two; the third had the same fault.
- F8. In the TypeScript through-route check, an entering link closes `legIn` for itself and `legOut` for its reverse (and the opposite for a leaving link), as `Eff::derive` does. `same_intervention` adds each named link's reverse before it compares leg sets.
- F9. `Figures::of` rounds the values as the proposals file stores them (`r1` for percentages, rises and per-seed series; `r2` for the interval ends, then the half width from the rounded ends). `confirmed::owned` reads exactly those values back, so a reapplied rule drops the same options. `Figures` holds its pairs as a `Cow` for this. The search's own ranking uses the same function, so it sees rounded figures too. Because the method of publication changed, `REPORT_METHOD` is `paired-t-4`, as its doc comment requires.

## Risks

- The published proposals file reads as stale (`method`) until the full round regenerates it.
- The search ranking can differ from earlier rounds where two options differed by less than a rounding step.

## Citations

No new equations or parameters. The curb fallback follows the existing rule in `traffic-simulation` (blocks under 20 m, gates). Intervals keep the 95% Student t level of `[WebTAG-M3.1]` already cited in `paired.rs`.
