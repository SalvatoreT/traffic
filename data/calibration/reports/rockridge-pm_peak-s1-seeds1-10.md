# rockridge-pm_peak-s1 over 10 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10)

Seeds are the fixed list above, none chosen; each run is 60 minutes from the same start. Interval = 95% interval of the mean (Student t, n - 1 degrees of freedom). Run-to-run noise only: demand is fixed, so day-to-day variation is not in these intervals.

## Stability rule (design decision D16)

| Check | Rule | Result | Pass |
| --- | --- | --- | --- |
| Cars cleared from gridlock near the study area (judged zone) | mean per hour below 1.00 | 0.00 (min 0.00, max 0.00) | yes |
| Entry backlog | below 2.0% in at least 90% of seeds | 10 of 10 seeds | yes |
| Runaway growth | no seed adds more than 2.0 points of backlog in the second half | none | yes |
| Arterial speed | mean above 4.0 m/s | 7.74 m/s | yes |

**Verdict: stable.** Old rule (zero removals, backlog under 2%, speed above 4 m/s, every seed): 1 of 10 seeds pass.

## Metrics over seeds

| Group | Metric | Unit | Mean | SD | Min | Max | 95% interval |
| --- | --- | --- | --- | --- | --- | --- | --- |
| health | gridlock removals | vehicles | 2.00 | 1.49 | 0.00 | 4.00 | 0.93 to 3.07 |
| health | gridlock removals per hour | veh/h | 2.00 | 1.49 | 0.00 | 4.00 | 0.93 to 3.07 |
| health | entry backlog | % of spawned | 1.56 | 0.21 | 1.13 | 1.91 | 1.41 to 1.71 |
| health | backlog growth in the second half of the run | points of spawned | 0.84 | 0.20 | 0.50 | 1.10 | 0.69 to 0.98 |
| health | completed trips | trips | 22765.40 | 139.52 | 22606.00 | 23037.00 | 22665.60 to 22865.20 |
| health | arterial mean speed | m/s | 7.74 | 0.13 | 7.54 | 7.92 | 7.65 to 7.83 |
| health | arterial mean speed, last 15 min | m/s | 7.58 | 0.15 | 7.30 | 7.76 | 7.47 to 7.69 |
| junction recovery | courtesy admissions per hour | veh/h | 249.70 | 29.91 | 212.00 | 303.00 | 228.31 to 271.09 |
| junction recovery | yield fallback admissions per hour | veh/h | 132.80 | 16.65 | 116.00 | 166.00 | 120.89 to 144.71 |
| junction recovery | conflict bypass admissions per hour | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| junction recovery | vehicles removed while held in a node, per hour | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | cars cleared from gridlock per hour, judged (near the study area, and far ones whose chain reaches it) | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | cars cleared from gridlock per hour, near the study area | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | cars cleared from gridlock per hour, farther out | veh/h | 2.00 | 1.49 | 0.00 | 4.00 | 0.93 to 3.07 |
| gridlock by place | cars cleared from gridlock per hour, farther out with a chain into the judged zone | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | trips waiting at origins in the judged zone at the end | trips | 2.80 | 2.62 | 0.00 | 8.00 | 0.93 to 4.67 |
| cut-through | local vehicle-miles, surface gates to the freeway | veh-miles | 40.07 | 4.66 | 33.38 | 45.34 | 36.74 to 43.40 |
| cut-through | share of local vehicle-miles, surface gates to the freeway | % | 10.3 | 1.0 | 8.6 | 11.7 | 9.6 to 11.0 |
| cut-through | local vehicle-miles, freeway to the surface gates | veh-miles | 33.50 | 3.59 | 28.39 | 38.58 | 30.93 to 36.06 |
| cut-through | share of local vehicle-miles, freeway to the surface gates | % | 8.6 | 0.7 | 7.1 | 9.4 | 8.1 to 9.1 |
| bypass | corridor trips using the bypass, Hillegass Avenue vs College Avenue N | trips | 44.90 | 4.23 | 39.00 | 53.00 | 41.88 to 47.92 |
| bypass | corridor trips, Hillegass Avenue vs College Avenue N | trips | 1426.30 | 44.06 | 1363.00 | 1508.00 | 1394.79 to 1457.81 |
| bypass | corridor trips using the bypass, Hillegass Avenue vs College Avenue S | trips | 74.90 | 11.50 | 60.00 | 89.00 | 66.67 to 83.13 |
| bypass | corridor trips, Hillegass Avenue vs College Avenue S | trips | 1064.50 | 51.92 | 987.00 | 1150.00 | 1027.36 to 1101.64 |
| headline share | Hillegass Avenue NB from freeway | % | 48.4 | 3.0 | 44.2 | 52.7 | 46.3 to 50.5 |
| share | Hillegass Avenue NB to Benvenue Avenue | % | 2.9 | 1.1 | 1.1 | 4.6 | 2.1 to 3.7 |
| share | Hillegass Avenue NB to College Avenue | % | 14.9 | 2.9 | 10.8 | 20.8 | 12.8 to 16.9 |
| share | Hillegass Avenue NB to Alcatraz Avenue WB | % | 40.8 | 3.8 | 35.9 | 47.3 | 38.1 to 43.5 |
| headline share | Colby Street NB from freeway | % | 48.5 | 3.1 | 43.0 | 53.2 | 46.3 to 50.7 |
| share | Colby Street NB to Alcatraz Avenue WB | % | 48.5 | 2.6 | 45.2 | 54.1 | 46.7 to 50.4 |
| share | Colby Street NB to Telegraph Avenue | % | 41.6 | 4.7 | 33.5 | 48.8 | 38.2 to 44.9 |
| share | Colby Street NB to College Avenue | % | 3.9 | 0.9 | 2.9 | 5.8 | 3.2 to 4.6 |
| share | Hillegass Avenue SB from Alcatraz Avenue WB | % | 41.1 | 4.6 | 34.7 | 47.9 | 37.8 to 44.3 |
| share | Hillegass Avenue SB from Benvenue Avenue | % | 16.8 | 3.4 | 12.4 | 22.3 | 14.3 to 19.2 |
| share | Hillegass Avenue SB from College Avenue | % | 19.5 | 3.8 | 14.1 | 23.5 | 16.8 to 22.3 |
| headline share | Hillegass Avenue SB to freeway | % | 60.9 | 2.3 | 58.0 | 65.3 | 59.2 to 62.5 |
| share | Colby Street SB from Alcatraz Avenue EB | % | 30.0 | 4.6 | 23.5 | 38.4 | 26.7 to 33.3 |
| share | Colby Street SB from Alcatraz Avenue WB | % | 20.7 | 3.1 | 16.3 | 26.5 | 18.5 to 22.9 |
| share | Colby Street SB from Telegraph Avenue | % | 27.9 | 3.3 | 21.5 | 31.8 | 25.5 to 30.3 |
| headline share | Colby Street SB to freeway | % | 45.8 | 2.6 | 39.6 | 49.0 | 44.0 to 47.7 |
| share | Colby Street SB to Forest Street | % | 11.5 | 2.0 | 9.4 | 15.5 | 10.1 to 12.9 |
| ramp share | onto freeway via College Avenue | % | 22.4 | 2.1 | 18.8 | 25.0 | 21.0 to 23.9 |
| ramp share | onto freeway via Hillegass Avenue | % | 17.5 | 1.9 | 15.6 | 21.2 | 16.2 to 18.9 |
| ramp share | onto freeway via Martin Street | % | 15.3 | 1.9 | 12.9 | 18.9 | 13.9 to 16.6 |
| ramp share | onto freeway via Colby Street | % | 14.9 | 1.4 | 12.7 | 17.0 | 13.9 to 15.9 |
| ramp share | onto freeway via Telegraph Avenue north of Alcatraz Avenue | % | 14.9 | 2.1 | 12.2 | 18.5 | 13.4 to 16.3 |
| ramp share | onto freeway via Benvenue Avenue | % | 6.3 | 0.9 | 5.0 | 8.0 | 5.6 to 6.9 |
| ramp share | from freeway via College Avenue | % | 9.8 | 1.6 | 7.5 | 13.0 | 8.7 to 11.0 |
| ramp share | from freeway via Martin Street | % | 13.0 | 1.6 | 11.0 | 16.5 | 11.9 to 14.2 |
| ramp share | from freeway via Colby Street | % | 13.1 | 1.1 | 11.3 | 15.1 | 12.3 to 13.9 |
| ramp share | from freeway via Hillegass Avenue | % | 9.9 | 1.5 | 7.9 | 11.9 | 8.8 to 11.0 |
| ramp share | from freeway via Benvenue Avenue | % | 2.8 | 0.8 | 1.4 | 4.0 | 2.3 to 3.4 |
| corridor flow | Telegraph N median link flow | veh/h | 1118.04 | 69.51 | 1008.00 | 1232.40 | 1068.32 to 1167.76 |
| corridor flow | Telegraph S median link flow | veh/h | 976.20 | 53.78 | 880.80 | 1062.00 | 937.73 to 1014.67 |
| corridor flow | College N median link flow | veh/h | 307.56 | 28.98 | 246.00 | 340.80 | 286.83 to 328.29 |
| corridor flow | College S median link flow | veh/h | 630.60 | 51.09 | 543.60 | 698.40 | 594.06 to 667.14 |
| corridor flow | Claremont N median link flow | veh/h | 449.28 | 31.13 | 404.40 | 496.80 | 427.01 to 471.55 |
| corridor flow | Claremont S median link flow | veh/h | 478.68 | 31.50 | 445.20 | 531.60 | 456.15 to 501.21 |
| corridor flow | Alcatraz E median link flow | veh/h | 546.84 | 20.59 | 506.40 | 579.60 | 532.11 to 561.57 |
| corridor flow | Alcatraz W median link flow | veh/h | 329.52 | 35.63 | 270.00 | 393.60 | 304.03 to 355.01 |
| corridor flow | Hillegass N median link flow | veh/h | 114.12 | 10.11 | 98.40 | 134.40 | 106.89 to 121.35 |
| corridor flow | Hillegass S median link flow | veh/h | 134.76 | 21.26 | 108.00 | 177.60 | 119.55 to 149.97 |
| corridor flow | Colby N median link flow | veh/h | 130.44 | 14.41 | 111.60 | 156.00 | 120.13 to 140.75 |
| corridor flow | Colby S median link flow | veh/h | 122.52 | 15.49 | 99.60 | 148.80 | 111.44 to 133.60 |
| corridor flow | Martin E median link flow | veh/h | 132.48 | 23.01 | 106.80 | 166.80 | 116.02 to 148.94 |
| corridor flow | Martin W median link flow | veh/h | 159.48 | 35.61 | 124.80 | 214.80 | 134.01 to 184.95 |

## Intent map: through cars by where they come from and where they are going

Through = neither trip end is in the study area. Groups are the approach groups of the area config (data/areas); a node that is not a gate takes the group of the nearest surface gate (ASSUMPTION). The arterial is the one a trip would use on the shortest free-flow path with the study area's residential and service streets closed, where that path runs on a boundary street near the study area.

Model figures are the mean of 10 seed(s), per hour of the run. Basis: OBSERVED = read from the resident volunteer count of Feb 25, 2025 or its headline shares; ASSUMPTION = inferred from those numbers or chosen.

### Colby Street NB

Observed: block volume 174 veh/h, whole-street cars 102, so through cars 102 to 145 veh/h. Model: 146 through cars per hour.

Observed (PM): 182 cars entered at the south end, 102 drove the whole street, 164 left it at Alcatraz Ave (131 left, 32 right, 1 straight), and 47% of the block's trips came from a freeway (the headline share). ASSUMPTION: freeway-origin cars that do not end along the street are 65 veh/h (the 82 freeway-origin trips on the block, 47% of 174, times the 182 / (182 + 47) of its cars that entered at the south end rather than joining on the way), spread over the 164 exits in proportion (0.40); the other through cars come from the Telegraph Ave and south-side approaches that feed the street's south end. Ranges: low = 131 (32) x 0.47 x 0.62 (the whole-street share of exits), high = 131 (32) x 0.47.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | OBSERVED turn count x ASSUMPTION share (131 left turns x 0.40) | 52 (38 to 62) | 62 | within |
| Telegraph Ave and south-side traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | ASSUMPTION: the through left-turners (131 x 0.62 = 81) that are not off-ramp traffic | 29 (19 to 43) | 41 | within |
| SR-24 off-ramp traffic using Colby St to reach College Ave and Berkeley (right at Alcatraz Ave) | OBSERVED turn count x ASSUMPTION share (32 right turns x 0.40) | 13 (9 to 15) | 7 | below |
| Telegraph Ave and south-side traffic using Colby St to reach College Ave and Berkeley | ASSUMPTION: the through right-turners (32 x 0.62 = 20) that are not off-ramp traffic | 7 (5 to 11) | 27 | above |
| Intents listed, together | | 101 (71 to 131) | 138 | |
| Other through cars (no intent listed) | | | 9 | |

Model through cars by origin and destination group (largest 12 of 40 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 62.1 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 17.3 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 14.7 | Claremont Avenue then College Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 8.8 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 7.6 | none near the study area |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.4 | Telegraph Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 3.6 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 3.4 | SR-24 then Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 3.3 | Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 3.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | Alcatraz Ave from the west (Emeryville side) | 2.9 | College Avenue then Alcatraz Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 2.4 | Claremont Avenue |
| other pairs | | 12.9 | |

By the arterial these cars would otherwise use: Telegraph Avenue 100 veh/h; Claremont Avenue then College Avenue 16 veh/h; Claremont Avenue 9 veh/h; none near the study area 8 veh/h; SR-24 then Claremont Avenue then College Avenue 3 veh/h; Alcatraz Avenue then Claremont Avenue 3 veh/h.

### Hillegass Avenue NB

Observed: block volume 110 veh/h, whole-street cars 48, so through cars 48 to 95 veh/h. Model: 108 through cars per hour.

Observed (PM): 94 cars entered at the south end, 48 drove the whole street, 109 left it at Alcatraz Ave (43 west, 54 east, 12 straight), and 47% of the block's trips came from a freeway. ASSUMPTION: freeway-origin through cars are 40 veh/h (52 freeway-origin trips times 94 / (94 + 29)), spread over the exits in proportion (0.37); the through share of exits is 48 / 109 = 0.44.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Hillegass Ave to reach Alcatraz Ave west and Telegraph Ave north | OBSERVED turn count x ASSUMPTION share (43 left turns x 0.37) | 16 (9 to 20) | 27 | above |
| SR-24 off-ramp traffic using Hillegass Ave to reach College Ave and Berkeley | OBSERVED turn count x ASSUMPTION share (54 right turns x 0.37) | 20 (11 to 25) | 32 | above |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach Alcatraz Ave west | ASSUMPTION: through exits (43 x 0.44) that are not off-ramp traffic | 3 (0 to 10) | 10 | within |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach College Ave and Berkeley | ASSUMPTION: through exits (54 x 0.44) that are not off-ramp traffic | 4 (0 to 13) | 28 | above |
| Intents listed, together | | 43 (20 to 68) | 98 | |
| Other through cars (no intent listed) | | | 11 | |

Model through cars by origin and destination group (largest 12 of 44 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 21.1 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 19.1 | SR-24 |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 15.2 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 6.7 | SR-24 then Claremont Avenue then College Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 6.5 | SR-24 then Claremont Avenue |
| College Ave from the north (Berkeley) | Alcatraz Ave from the west (Emeryville side) | 6.2 | College Avenue then Alcatraz Avenue |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 5.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 4.0 | Claremont Avenue then College Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Telegraph Ave from the north (Berkeley) | 2.4 | none near the study area |
| Telegraph Ave to the south (downtown Oakland) | College Ave from the north (Berkeley) | 1.9 | Telegraph Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 1.6 | Telegraph Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Ashby Ave from the west (Emeryville and I-80) | 1.6 | SR-24 then Telegraph Avenue |
| other pairs | | 17.1 | |

By the arterial these cars would otherwise use: Telegraph Avenue 47 veh/h; SR-24 20 veh/h; College Avenue then Alcatraz Avenue 7 veh/h; SR-24 then Claremont Avenue then College Avenue 7 veh/h; SR-24 then Claremont Avenue 7 veh/h; none near the study area 5 veh/h.

### Hillegass Avenue SB

Observed: block volume 160 veh/h, whole-street cars 79, so through cars 79 to 120 veh/h. Model: 131 through cars per hour.

Observed (PM): 178 cars entered at the top (76 turned in from Alcatraz Ave west, 98 from the east, 4 came straight from the north), 79 drove the whole street, and 68% of the block's trips (109 veh/h) went to a freeway. ASSUMPTION: freeway-bound cars that did not join mid-street are 87 veh/h (109 x 178 / (178 + 44)), half of the 174 turn-ins; low = the whole-street share of the turn-ins (0.45), high = the freeway-bound share without the mid-street correction (0.63).

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Telegraph Ave, Alcatraz Ave west and West Berkeley traffic turning off Alcatraz Ave onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (76 turn-ins x 0.50) | 38 (34 to 48) | 41 | within |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (98 turn-ins x 0.50) | 49 (44 to 62) | 54 | within |
| Intents listed, together | | 87 (78 to 110) | 94 | |
| Other through cars (no intent listed) | | | 37 | |

Model through cars by origin and destination group (largest 12 of 43 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 39.1 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 25.2 | College Avenue then Claremont Avenue then SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 18.7 | College Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 16.3 | Claremont Avenue then SR-24 |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 8.6 | College Avenue then Claremont Avenue then SR-24 |
| Emeryville and West Oakland streets (55th to 67th Streets) | Claremont Ave and Tunnel Rd toward the hills | 3.3 | Alcatraz Avenue then Claremont Avenue |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 2.3 | none near the study area |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 2.0 | Claremont Avenue |
| Telegraph Ave from the north (Berkeley) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 1.6 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | Claremont Ave and Tunnel Rd toward the hills | 1.5 | none near the study area |
| Alcatraz Ave from the west (Emeryville side) | Claremont Ave and Tunnel Rd toward the hills | 1.4 | Alcatraz Avenue then Claremont Avenue |
| San Pablo Ave (Emeryville and West Oakland) | Claremont Ave and Tunnel Rd toward the hills | 1.1 | Alcatraz Avenue then Claremont Avenue |
| other pairs | | 9.8 | |

By the arterial these cars would otherwise use: Telegraph Avenue 41 veh/h; College Avenue then Claremont Avenue then SR-24 34 veh/h; College Avenue 19 veh/h; Claremont Avenue then SR-24 17 veh/h; none near the study area 9 veh/h; Alcatraz Avenue then Claremont Avenue 6 veh/h.

### Colby Street SB

Observed: block volume 160 veh/h, whole-street cars 39, so through cars 39 to 117 veh/h. Model: 125 through cars per hour.

Observed (PM): 139 cars entered at the top (76 from Alcatraz Ave west, 50 from the east, 13 from the north), 39 drove the whole street, 45% of the block's trips (72 veh/h) went to a freeway and 22% came by way of Telegraph Ave. ASSUMPTION: freeway-bound cars that did not join mid-street are 46 veh/h (72 x 139 / (139 + 79)), 0.365 of the 126 turn-ins; low = the whole-street share (0.31), high = the unadjusted freeway share (0.57). The Telegraph Ave cars are the 22% x 160 = 35 of the 76 west turn-ins.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Southbound Telegraph Ave traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (35 Telegraph Ave cars x 0.365) | 13 (11 to 20) | 19 | within |
| Alcatraz Ave west, Ashby Ave and West Berkeley traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (41 other west turn-ins x 0.365) | 15 (13 to 23) | 21 | within |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (50 east turn-ins x 0.365) | 18 (15 to 29) | 34 | above |
| Intents listed, together | | 46 (39 to 72) | 74 | |
| Other through cars (no intent listed) | | | 51 | |

Model through cars by origin and destination group (largest 12 of 62 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 18.4 | Telegraph Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 16.9 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 12.1 | Telegraph Avenue |
| Shattuck Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 8.5 | none near the study area |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 8.1 | Claremont Avenue then SR-24 |
| Emeryville and West Oakland streets (55th to 67th Streets) | Claremont Ave and Tunnel Rd toward the hills | 7.8 | Alcatraz Avenue then Claremont Avenue |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 6.4 | College Avenue then Claremont Avenue then SR-24 |
| San Pablo Ave (Emeryville and West Oakland) | Claremont Ave and Tunnel Rd toward the hills | 4.3 | Alcatraz Avenue then Claremont Avenue |
| Ashby Ave from the west (Emeryville and I-80) | SR-13 Warren Freeway (via SR-24 east) | 3.7 | SR-24 |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 3.3 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 3.1 | SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 3.0 | Telegraph Avenue |
| other pairs | | 29.6 | |

By the arterial these cars would otherwise use: Telegraph Avenue 54 veh/h; none near the study area 25 veh/h; Alcatraz Avenue then Claremont Avenue 16 veh/h; SR-24 10 veh/h; Claremont Avenue then SR-24 8 veh/h; College Avenue then Claremont Avenue then SR-24 6 veh/h.

### Study area, all residential and service streets

Model: 727 through cars per hour.

Model through cars by origin and destination group (largest 12 of 110 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 75.8 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 73.5 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 61.5 | Telegraph Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 50.3 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 46.6 | Claremont Avenue then College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 36.7 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 25.6 | Claremont Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 22.5 | Claremont Avenue then SR-24 |
| Emeryville and West Oakland streets (55th to 67th Streets) | Claremont Ave and Tunnel Rd toward the hills | 20.4 | Alcatraz Avenue then Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 19.2 | SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 17.3 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 14.3 | Claremont Avenue |
| other pairs | | 263.7 | |

By the arterial these cars would otherwise use: Telegraph Avenue 377 veh/h; none near the study area 81 veh/h; Claremont Avenue 65 veh/h; Claremont Avenue then College Avenue 48 veh/h; Alcatraz Avenue then Claremont Avenue 42 veh/h; SR-24 30 veh/h.

By origin group: South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 166; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 132; SR-24 eastbound off-ramps (arriving from Oakland and I-980) 120; Telegraph Ave from the north (Berkeley) 62; Telegraph Ave to the south (downtown Oakland) 43; Ashby Ave from the west (Emeryville and I-80) 33; College Ave from the north (Berkeley) 28; Emeryville and West Oakland streets (55th to 67th Streets) 28; West Oakland to the southwest (Adeline St, Market St) 24; Claremont Ave and Tunnel Rd toward the hills 23.

By destination group: SR-24 westbound on-ramps (toward Oakland and I-980) 205; Telegraph Ave from the north (Berkeley) 139; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 109; Claremont Ave and Tunnel Rd toward the hills 71; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 65; Alcatraz Ave from the west (Emeryville side) 36; Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) 17; Shattuck Ave from the north (Berkeley) 16; Telegraph Ave to the south (downtown Oakland) 16; College Ave from the north (Berkeley) 14.


Per-seed detail: `rockridge-pm_peak-s1-seed1.md` (seed 1 in full).
