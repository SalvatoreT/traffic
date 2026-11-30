## Context

Each driver routes on its own perceived link and movement costs, drawn once per trip [DaganzoSheffi1977], [Sheffi1985]. `route::Perceived` finds that route with a forward Dijkstra over link starts. It runs a time-binned queue first and falls back to an exact `(cost, link)` heap when a tie sits on the chosen path. An external audit, profiled on an Apple M3 Pro, put this search at 53% of step CPU: 32% from departures and 21% from en-route reroute checks. It counted 47% in `relax` and 5.8% in clearing the distance array.

The lead session required every change in this round to be a pure speedup: byte-identical results natively and in WebAssembly, with float operation order kept and no change to random draws.

## Goals / Non-Goals

**Goals:** less work per perceived search and fewer searches, with byte-identical output.

**Non-Goals:** changing route choice, tie handling, queue order or any model parameter. Bugs noticed along the way are reported to the lead, not fixed here.

## Decisions

### One stamped label per link

`dist`, `pred` and `tied` were three arrays, and every search cleared `dist` over all links. They are now one array of `{dist, pred, stamp, tied}`. A label whose stamp differs from the current search reads as unreached (infinite distance), which is what the cleared array held. Stamps restart from 1 after a wrap, with every label reset at that point. An unreached link gets a label only when the candidate cost is below infinity, as `c < INF` required before. The old arrays left stale `pred` and `tied` values behind, but no search read them except on links it had labeled.

### Noise branch and key outside the arc loop

The perceived-cost draw is skipped when the driver has no noise or the dispersion is zero. That test, the `seed ^ SALT_MV` key and the first-link filter are now const generic parameters of `relax`, so the loop body carries no per-arc branch for them. The draw keeps the same expression and order: `(seconds + deviation * z).max(0.0)`.

### Reuse the searched cost in `accept_switch`

The search sums `0 + s1 + s2 + ... + last` with the same perceived terms `path_cost` adds in the same order. It uses the same `link_cost` slice and movement costs, cached since the last `perceived.invalidate()`. Every write to `link_cost` or `mv_cost` in the simulation is followed by `apply_mv_times`, which invalidates that cache. `plan_cost_below` returns the cost only for a perceived search from a link that appended links. The curb-return path, the table walk without noise and a start link that already reaches the goal still call `path_cost`. A temporary assertion compared the two values bit for bit on the PM run with no mismatch.

### Skip a forced reroute

`consider_reroute` returns before searching when the current route is valid (finite cost), only its last link reaches the destination, and every link from the current one up to the last has exactly one open exit (movement allowed and target link open). The table walk and the perceived search consider only open exits, so either search can return only the current route or fail under the limit. `accept_switch` rejects both. Router tables and the perceived arc cache are pure functions of the current costs, so not building one at this point changes nothing later. About 2% of reroute evaluations qualify in the PM peak.

### Reuse the first leg of an assumed-movement route

From an origin node, `try_via_move` and `try_bypass` searched to the movement's approach link and kept only the first link. They then searched again from that link to the same target. In the exact queue a link's parent is the predecessor with the smallest `(label, link)` among those that reach its label. Starting from the first link can only raise labels of links off the chosen path, never lower them, so every link on the path keeps its parent. The time-binned queue returns the exact result whenever no tie is on the path. The table walk without noise is the same walk in both cases. A temporary assertion compared the reused tail with the second search on more than 40,000 via routes and on 46 bypasses (baseline demand with the twelve busiest counted movements banned) and found no mismatch.

### Dropped: dead-end pruning from cached goal tables

The audit suggested skipping arcs into links whose cost-to-go to the goal is infinite, using the router's table only when it is already cached. Measured on the PM run, about 10% of perceived searches find a cached table, and about 12% of links are dead ends for that goal. Most of those end at the boundary and stop after one relaxation. The gain is under 1% of search time. Keeping the output identical would also depend on the time-binned queue being independent of pop order, which the code relies on but does not test, so the pruning was not added.

## Risks / Trade-offs

- [The reused cost assumes the perceived arc cache matches current costs] → every cost write is followed by an invalidation today. A future cost write without one would make the reused value differ from `path_cost`, and the search would already be running on stale costs.
- [Generation stamps add 8 bytes per link] → one array of 16-byte labels replaces three arrays, and a search touches one cache line per label instead of three.
