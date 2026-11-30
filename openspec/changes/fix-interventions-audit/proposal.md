## Why

An external audit of the intervention, explore and UI code found nine defects. The lead checked each against the code and kept all nine (F1 to F9 in the audit decisions). Together they mean a mid-block filter strands the addresses on its own block, the access check misses blocks sealed at both ends, a hump drawn on the map sits at the wrong place on links whose drawn length differs from the simulated one, and the displacement rule can answer differently on a published file than it did in the run that made it.

## What Changes

- A mid-block modal filter no longer makes the addresses on its block unroutable: trips to and from the block use its end junctions (F1).
- The access check also rejects a package that leaves an in-study car block with no way in from a gate or no way out to one, even when its end nodes stay reachable. Blocks that are the baseline's own dead ends are exempt (F2).
- The redistribution precompute labels each traced item through the change that holds it, so ban-set items keep the set's label (F3).
- A speed hump's reverse-direction position is proportional to the reverse link's length. Hump positions in `#v1` links are simulation meters; the UI converts to and from drawn geometry at the boundary (F4).
- Worker frames carry the restart count; the client drops frames from before its latest restart (F5).
- A stored redistribution diagnostic reports the current `REPORT_METHOD` (F6).
- Trip diagnostics (`wander`) start from the first driven link, not the flow's origin node (F7).
- A leg filter that names one direction of a leg closes it in both directions in the TypeScript through-route check, and `same_intervention` treats the two spellings as one intervention (F8).
- `Figures::of` applies the publication rounding, so the displacement rule gives the same drops on a stored file as in the run. `REPORT_METHOD` becomes `paired-t-4` (F9).

## Impact

- Capabilities: interventions, proposals, simulator-ui, traffic-simulation.
- Code: `crates/sim/src/eff.rs`, `sim.rs`, `sim/curb.rs`, `sim/initial.rs`, `wander.rs`, `explore/{mod,cands,report,paired,decode,confirmed,bansets}.rs`; `src/lib/{hash,selection,blocked,junctionends,throughroutes,redistribution,proposals}.ts`; `src/sim/{protocol,worker,client}.ts`; `tools/precompute-redistribution.ts`.
- Data: published proposals carry `paired-t-3`, so they read as stale until the next full round regenerates them. The published packages all pass the new access check.
