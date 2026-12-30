## Context

The model meets the 75 with 0 cars, so the target is an error term the fit cannot remove. It can still pull on the flows that share links with it. The AM reading of the same turn is 5, below the minimum of 25 for a movement station, so without the PM figure the station disappears.

## Decisions

1. **One change only (project lead, 2026-12-29).** The cars counted straight from Colby St into Forest St stay unread, and the ramp shares via Colby St stay in the fit. Both were in round 61, and the Forest St trips are what made it fail. They wait for facts about Forest St at Claremont Ave (`docs/data-needs.md`, item 9).
2. **Leave the figure out instead of lowering its weight.** A quarter of the weight still pulls toward a number the block count rules out. 19 cars would make the exits add up, but that is a guess about the digits, so it is not used as a target.
3. **Stop on an excluded entry that matches nothing, and report a low-confidence one.** The error went unseen from the round that added the entry until round 61. The round ran with a stop for both lists. After the verdict the stop for `lowConfidenceMovements` became a line in the fit report, because the published config holds the entry that never matched and its membership evidence is tied to the hash of that file. A changed config would need a new loop.
4. **The split stays.** Movement stations are not in the split manifest.
5. **Keep rule, set before the run.** `npm run keep-rule` with the 60 seeds of round 56 as the baseline and seeds 1 to 20 of the candidate, on the stations both sides have. A pass means no worse than round 56 beyond seed noise. I expect little change.
6. **Round 56 stays published, and the code stays (project lead, 2026-12-30).** The candidate passed the keep rule with no line better and no flow changed beyond seed noise. Adopting it would have meant recomputing the proposals, the finished hours and the redistribution for the same behavior. The next round starts with the entry in `evidence/excluded-movement.json`.

## Risks

- The membership loop pools its own route choice again, so the candidate differs from round 56 by the loop's noise as well as by the correction. A failure on a line near its limit can come from that noise. The report then says so, and more seeds do not settle it, because the noise is in the demand and not in the runs.
