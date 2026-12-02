## Context

The project lead's requests on 2026-12-02, in order:

> Update the https://traffic.transit.directory/assumptions#where-cars-cut-through section to have maps like it had earlier! Show me what they'll look like before you land the change on main.

> Have all the lines for the maps originate and end on one of the 5 boarders streets

> also the Colby Street northbound arrows are hard to see a bit

> Fewer arrows, maps with their where cars cut through data

The five border streets are the area's `boundary`: Telegraph Ave, Alcatraz Ave, College Ave, Claremont Ave and SR-24. Inside the Rockridge study area every link that is not a residential or service street belongs to one of them.

## Decisions

### D1. Passages, not whole routes

The traced hour (`corridor-trace.ts`) already gives each counted through car's route. A passage is a run of consecutive side-street links (residential or service, inside the study area) with a link before and after it. Such a run begins where the car turns off a street that is not a side street and ends where it turns onto one, so it begins and ends at a border street or at the edge of the area. A car that drives a border street between two side-street stretches makes two passages. A run with no link after it, because the car was still driving at the end of the hour, is left out of the map data; the flow's cars an hour still count it.

Per flow and period the file stores `links` (link id, cars an hour, each car once per link), `enter` and `leave` (node id, passages an hour). Only side-street links are stored, so the file is 156 KB rather than 219 KB when it carried whole routes. All other content is unchanged; the traced runs reproduce the stored baseline's through cars by reason, as before.

### D2. Drawing a flow

The map keeps a link that carries at least 8% of the flow's cars an hour and at least one car, the same cut as a reason map (`SHOW_SHARE`, `MIN_VPH`; ASSUMPTION: display threshold). Of two opposite directions on a block, the one under half the other is dropped, as on the reason maps. Then fragments go: a kept link stays only if its start node touches a non-side-street link or has a kept link arriving that is not its own reverse, and likewise at its end node. This repeats until nothing changes. Every line left begins and ends at a border street. A chain broken by one block under the cut is dropped as a whole; it carried few of the flow's cars.

The From and To labels name the border street with the most passages starting (or ending) at drawn nodes, marked at its busiest node. The street at a node is the non-side street inside the area first, then the freeway, then any other street there. The text under the map uses the same names. A flow with no cars in the default period is drawn for the period where it has the most, and says so.

### D3. Arrows

On heavy lines a violet arrowhead with a white edge reads as another dash. Arrowheads are now filled with the casing color (white, or dark violet in the dark theme) and outlined in the line color, with half-width equal to their half-length (it was 0.75), so they stand out from the dashes in both themes. They are thinned: heaviest links first, an arrow is skipped when one on the same street, within 30° of the same heading, is closer than 220 m (ASSUMPTION: display spacing). Colby St northbound goes from seven arrows to two. The rule is in the shared map builder, so the reason maps under "Why cars cut through" change the same way.

### D4. One card per flow

The lead asked for each map to sit with its figures, so the table is replaced by cards in a grid, one column on phones. Each card has the flow's name as an anchored heading, a definition list of cars an hour and share for every period (lead period first), the map, the path in words with the period and the widest line, and the "Why these cars are here" disclosure. "Smaller flows" is a last card with the folded total and its disclosure, followed by a line with all through cars per period. The fold share and its wording are unchanged. The anchor ids (`flow-<corridor>-<direction>`) stay stable for links.

The text page keeps its Markdown table, which serves agents better, and adds "Typical path, <period>: …" under each headline flow.

## Risks

- Unfinished passages are left out of the maps, so a map's widest line can be a little below the flow's cars an hour. The caption gives the widest line, not the flow's total.
- The fragment rule can drop a lightly used variant that a person might still want to see. The disclosure and the text keep the reasons and streets.
