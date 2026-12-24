## Context

Round 56 on 60 seeds, Colby St southbound, modeled against counted (veh/h):

| Block | AM | PM |
| --- | --- | --- |
| Alcatraz Ave to 63rd St | 83 / 109 | 105 / 139 |
| 62nd St to 63rd St | 114 / 171 | 126 / 162 |
| 61st St to 62nd St | 118 / 167 | 104 / 160 |
| 60th St to 61st St | 147 / 182 | 159 / 159 |
| McAuley St to Claremont Ave | 123 / 163 | 143 / 162 |

The shortfall appears in the demand build. On the block between 62nd St and 63rd St the count-only fit carries 163 (AM) and 155 (PM), the final fit 114 and 117, and the simulator 114 and 126.

Fit tests in a copy of the repository, final fit without simulation (veh/h, AM / PM):

| Test | 62nd to 63rd | 61st to 62nd | Into Forest St | Into Claremont Ave southwest |
| --- | --- | --- | --- | --- |
| Counted | 171 / 162 | 167 / 160 | 67 / 59 | 100 / 84 |
| Round 56 | 114 / 117 | 118 / 100 | not a station | 116 / 122 |
| All StreetLight shares off | 161 / 154 | 158 / 137 | | 141 / 131 |
| Colby St southbound select-link share off | 112 / 117 | 116 / 100 | | 118 / 120 |
| All ramp shares off | 137 / 132 | 143 / 115 | | 137 / 142 |
| Implied volumes off, or capacity guard off | 114 / 117 | 118 / 100 | | 116 / 122 |
| Forest St station, no trips for it | 114 / 117 | 117 / 100 | 24 / 18 | 119 / 121 |
| Forest St station with trips | 123 / 123 | 122 / 107 | 56 / 49 | 96 / 98 |
| The same, Colby St ramp shares off | 149 / 144 | 150 / 127 | 56 / 45 | 113 / 117 |

The capacity guard moved one block by 1 veh/h. The Forest St trips of these tests were through trips only, from three gates.

The shares against each other, in freeway cars an hour on Colby St:

| Direction | 8% of the ramp count (AM / PM) | 45% or 47% of the block count (AM / PM) |
| --- | --- | --- |
| Southbound | 0.08 x 508 and 598 = 41 / 48 | 0.45 x 171 and 162 = 77 / 73 |
| Northbound | 0.08 x 524 and 617 = 42 / 49 | 0.47 x 134 and 174 = 63 / 82 |

The left figures are upper bounds, because the 8% applies to ramp cars from the north and the counts hold all ramp cars. In the model, nearly all southbound freeway cars at Claremont Ave (69 of 69 AM, 73 of 74 PM) take the ramp the 8% describes.

## Decisions

1. **Both fixes in one round (project lead, 2026-12-24).** The alternatives offered were the count fixes alone, which recover 4 to 9 cars an hour on the middle blocks, and recording the cause without a round.
2. **The ramp shares go, the select-link shares stay.** The select-link share describes the street that is counted, and its product with the count is a volume on that street. The ramp share describes the ramp, and 8% is a small slice of it, so a small error in the sample moves it a lot. This is a judgment (ASSUMPTION): both come from the same StreetLight analysis. Only the two Colby St lines leave the fit. The other nine ramp shares stay, and the targets file and the calibration report keep all eleven.
3. **Trips for the Forest St movement.** A station alone does not move the fit (24 and 18 cars), because few trips in the table can make the turn. The movement gets assumed flows like the eight others. Of the cars that left Colby St at Claremont Ave, 85 of 325 had driven the whole street (46 of 163 AM, 39 of 162 PM), so 26% of the movement is through traffic that enters at Alcatraz Ave. The other 74% starts in the study area. ASSUMPTIONS: the cars that go straight on have the same mix as the cars that turn, and nobody in the 74% came from outside on a side street.
4. **Destinations.** `south-oakland`, `hills-east`, `hills-northeast` and `college-north`: the groups that hold the streets southeast of Claremont Ave (Forest, Hudson, Shafter, Miles, Lawton, College) and Broadway. The detour limit of 1.3 keeps out pairs that would not go this way.
5. **The 75 leaves the fit.** The config listed it as doubtful, to give it a quarter of a movement's weight, but the entry left out the count's words "(College side)" and never matched, so round 56 fitted it at full weight. The model met it with 0 cars. An entry that matches no counted movement now stops the build. The count file keeps the figure as read. The assessment then has one PM station less, and the keep rule compares the stations both sides have.
6. **The split stays.** Movement stations are not in the split manifest, and re-freezing gives the same held-out set, so the committed file is unchanged.
7. **Keep rule, set before the run.** `npm run keep-rule` with the 60 seeds of round 56 as the baseline and seeds 1 to 20 of the candidate. Round 56 passes 85 of 89 and 16 of 18 stations in the PM peak (fitted, held out) and 72 of 77 and 17 of 19 in the AM peak. A pass means no worse. Whether the candidate is better is read from the same report and from the Colby St blocks.

## Risks

- AM recent fitted is the line that failed round 60. In the fit tests some AM counts on 55th St and 60th St moved further from their targets when the Forest St trips came in.
- PM cars that drive all of Colby St southbound were at 55 in the round 56 fit and 61 in the test, against 39 counted. Taking 74% of the new trips from the study area should lower that.
- More freeway cars on Colby St raise the Hudson St on-ramp or take cars from the other streets that feed it.

## Outcome

8. **Verdict: not adopted (project lead, 2026-12-24).** Against 60 seeds of round 56, PM held out falls from 16 to 15 of 18, AM fitted from 72 to 69 of 77, AM held out from 17 to 15 of 19, and the AM whole-street traversals fail on Colby St southbound (13 against 46 counted). The Forest St movement meets its counts (62 of 67 AM, 52 of 59 PM).
9. **Cause.** Straight cars hold up right turns on red in the single lane at Claremont Ave, the wait rises from 24 to 59 s in the AM peak, and the model's drivers leave Colby St. The signal with its observed 4 s green serves the counted cars in a model of the junction alone, with a wait close to the one the queue readings imply (72 against about 74 s, AM).
10. **No round 62 yet.** A round with a longer Colby St green was approved on the reading that the signal lacked capacity. The junction model showed that reading to be wrong, and the project lead chose to keep round 56 and get facts about Forest St at Claremont Ave first. Whether the Ayala Ave barricade stood on the day of the count is not known.
11. **The build code goes back too.** The corrected parser and the check on unmatched entries change the published fit, so round 56 would no longer rebuild byte for byte. The code is in commit 59127fd, and the spec delta is not applied (archived with `--skip-specs`).
