## Context

The spread rule (`local.spreadRadiusM`, an assumption) assigns a census block's resident workers and jobs in equal parts to every non-gate node on a residential street within 150 m of the block's centroid, or to the nearest such node when none is that close. Nodes are junctions and street ends. A long cul-de-sac has one node at its closed end and one at its junction. When every nearby centroid lies within the radius of the junction but not of the closed end, the junction takes the block, and the cul-de-sac carries no car in the model. Clifton Street east of Broadway is one: in OSM it ends at a private parking aisle of the campus, with private driveways along it, and the importer keeps no service roads.

## Decisions

1. **Distance to the street, for cul-de-sacs only.** A closed end that some centroid reaches within the radius already takes trip ends, and every other node keeps the node-distance rule. Only a closed end that no centroid reaches is matched by its distance to the street: a block whose centroid lies within the radius of any point of the cul-de-sac's polyline loads it. This leaves the study area unchanged (every closed end there is within the radius of some centroid) and changes 8 nodes outside it. Measuring every block against every street would move trip ends across the whole model for one street's sake.
2. **Equal parts, as before.** The closed end joins the block's node list and takes an equal share. The fit then scales its pairs like any others: the node ceilings come from the static fit, which already fits the leg counts, so they do not hold the street near its prior.
3. **Not leaving the leg out.** Dropping the Clifton leg would hide a count the model cannot produce. The memo [CCA-Transport2020] says the campus's own parking lots generated about 14 AM and 10 PM peak-hour trips in its site observation, against 113 and 51 veh/h counted on the leg in the two peaks, so the street's traffic is mostly not campus traffic and remains a fair target today.
4. **A switch in the config.** `local.deadEndFrontage` is absent in every earlier round, so their builds are unchanged and reproducible.
5. **Round scope.** The Broadway approaches at College Avenue and Broadway Terrace, which carried about 60% of the counted PM volume in round 57, are not changed here (project lead, 2026-12-12: fix the dead end and rerun).

## Risks

- If the rest of round 57's failure came from the other Broadway stations, as the held-out miss on 60th Street suggests, fixing Clifton Street alone will not pass the keep rule.
- Census block centroids are points; a block that wraps around a cul-de-sac with its centroid beyond the radius still misses it.
