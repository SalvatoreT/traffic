# rockridge-am_peak-s1 over 10 seeds (1, 2, 3, 4, 5, 6, 7, 8, 9, 10)

Seeds are the fixed list above, none chosen; each run is 60 minutes from the same start. Interval = 95% interval of the mean (Student t, n - 1 degrees of freedom). Run-to-run noise only: demand is fixed, so day-to-day variation is not in these intervals.

## Stability rule (design decision D16)

| Check | Rule | Result | Pass |
| --- | --- | --- | --- |
| Cars cleared from gridlock near the study area (judged zone) | mean per hour below 1.00 | 0.00 (min 0.00, max 0.00) | yes |
| Entry backlog | below 2.0% in at least 90% of seeds | 10 of 10 seeds | yes |
| Runaway growth | no seed adds more than 2.0 points of backlog in the second half | none | yes |
| Arterial speed | mean above 4.0 m/s | 9.01 m/s | yes |

**Verdict: stable.** Old rule (zero removals, backlog under 2%, speed above 4 m/s, every seed): 8 of 10 seeds pass.

## Metrics over seeds

| Group | Metric | Unit | Mean | SD | Min | Max | 95% interval |
| --- | --- | --- | --- | --- | --- | --- | --- |
| health | gridlock removals | vehicles | 0.20 | 0.42 | 0.00 | 1.00 | -0.10 to 0.50 |
| health | gridlock removals per hour | veh/h | 0.20 | 0.42 | 0.00 | 1.00 | -0.10 to 0.50 |
| health | entry backlog | % of spawned | 0.23 | 0.34 | 0.00 | 1.13 | -0.01 to 0.48 |
| health | backlog growth in the second half of the run | points of spawned | 0.15 | 0.26 | -0.05 | 0.81 | -0.03 to 0.34 |
| health | completed trips | trips | 20041.70 | 84.44 | 19853.00 | 20160.00 | 19981.30 to 20102.10 |
| health | arterial mean speed | m/s | 9.01 | 0.07 | 8.86 | 9.09 | 8.96 to 9.06 |
| health | arterial mean speed, last 15 min | m/s | 8.94 | 0.19 | 8.64 | 9.25 | 8.80 to 9.08 |
| junction recovery | courtesy admissions per hour | veh/h | 107.20 | 12.34 | 83.00 | 124.00 | 98.38 to 116.02 |
| junction recovery | yield fallback admissions per hour | veh/h | 44.10 | 7.05 | 38.00 | 56.00 | 39.06 to 49.14 |
| junction recovery | conflict bypass admissions per hour | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| junction recovery | vehicles removed while held in a node, per hour | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | cars cleared from gridlock per hour, judged (near the study area, and far ones whose chain reaches it) | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | cars cleared from gridlock per hour, near the study area | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | cars cleared from gridlock per hour, farther out | veh/h | 0.20 | 0.42 | 0.00 | 1.00 | -0.10 to 0.50 |
| gridlock by place | cars cleared from gridlock per hour, farther out with a chain into the judged zone | veh/h | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 to 0.00 |
| gridlock by place | trips waiting at origins in the judged zone at the end | trips | 0.40 | 0.84 | 0.00 | 2.00 | -0.20 to 1.00 |
| cut-through | local vehicle-miles, surface gates to the freeway | veh-miles | 21.66 | 2.47 | 18.63 | 25.63 | 19.90 to 23.42 |
| cut-through | share of local vehicle-miles, surface gates to the freeway | % | 7.2 | 0.8 | 6.0 | 8.4 | 6.7 to 7.8 |
| cut-through | local vehicle-miles, freeway to the surface gates | veh-miles | 20.33 | 3.59 | 16.13 | 26.81 | 17.76 to 22.90 |
| cut-through | share of local vehicle-miles, freeway to the surface gates | % | 6.8 | 1.2 | 5.4 | 8.7 | 6.0 to 7.6 |
| bypass | corridor trips using the bypass, Hillegass Avenue vs College Avenue N | trips | 35.80 | 5.53 | 24.00 | 46.00 | 31.84 to 39.76 |
| bypass | corridor trips, Hillegass Avenue vs College Avenue N | trips | 961.20 | 31.41 | 912.00 | 1025.00 | 938.73 to 983.67 |
| bypass | corridor trips using the bypass, Hillegass Avenue vs College Avenue S | trips | 33.00 | 7.30 | 24.00 | 46.00 | 27.78 to 38.22 |
| bypass | corridor trips, Hillegass Avenue vs College Avenue S | trips | 948.80 | 23.38 | 898.00 | 980.00 | 932.08 to 965.52 |
| headline share | Hillegass Avenue NB from freeway | % | 47.5 | 3.7 | 41.7 | 53.5 | 44.8 to 50.2 |
| share | Hillegass Avenue NB to Benvenue Avenue | % | 3.1 | 1.8 | 1.3 | 7.6 | 1.8 to 4.4 |
| share | Hillegass Avenue NB to College Avenue | % | 19.3 | 3.0 | 13.6 | 23.6 | 17.1 to 21.4 |
| share | Hillegass Avenue NB to Alcatraz Avenue WB | % | 33.1 | 3.2 | 27.1 | 39.3 | 30.8 to 35.4 |
| headline share | Colby Street NB from freeway | % | 54.8 | 4.4 | 48.1 | 60.6 | 51.7 to 58.0 |
| share | Colby Street NB to Alcatraz Avenue WB | % | 47.7 | 3.9 | 42.4 | 54.5 | 44.8 to 50.5 |
| share | Colby Street NB to Telegraph Avenue | % | 39.5 | 3.8 | 32.1 | 44.9 | 36.7 to 42.2 |
| share | Colby Street NB to College Avenue | % | 1.7 | 1.0 | 0.0 | 3.3 | 0.9 to 2.4 |
| share | Hillegass Avenue SB from Alcatraz Avenue WB | % | 28.6 | 3.5 | 22.1 | 34.2 | 26.1 to 31.0 |
| share | Hillegass Avenue SB from Benvenue Avenue | % | 5.3 | 2.1 | 1.8 | 9.8 | 3.8 to 6.8 |
| share | Hillegass Avenue SB from College Avenue | % | 11.5 | 2.7 | 4.8 | 14.5 | 9.6 to 13.4 |
| headline share | Hillegass Avenue SB to freeway | % | 59.4 | 5.7 | 50.4 | 66.7 | 55.3 to 63.4 |
| share | Colby Street SB from Alcatraz Avenue EB | % | 24.0 | 2.8 | 19.8 | 28.9 | 22.0 to 26.0 |
| share | Colby Street SB from Alcatraz Avenue WB | % | 13.9 | 2.9 | 8.8 | 18.1 | 11.9 to 16.0 |
| share | Colby Street SB from Telegraph Avenue | % | 16.4 | 3.2 | 12.1 | 21.8 | 14.1 to 18.6 |
| headline share | Colby Street SB to freeway | % | 46.8 | 4.3 | 37.7 | 53.2 | 43.8 to 49.9 |
| share | Colby Street SB to Forest Street | % | 13.0 | 2.4 | 10.6 | 18.1 | 11.3 to 14.7 |
| ramp share | onto freeway via College Avenue | % | 22.8 | 2.2 | 18.3 | 25.3 | 21.2 to 24.4 |
| ramp share | onto freeway via Hillegass Avenue | % | 15.4 | 1.5 | 12.9 | 17.8 | 14.3 to 16.5 |
| ramp share | onto freeway via Martin Street | % | 15.4 | 1.7 | 12.8 | 18.3 | 14.1 to 16.6 |
| ramp share | onto freeway via Colby Street | % | 16.1 | 1.8 | 12.2 | 18.3 | 14.8 to 17.4 |
| ramp share | onto freeway via Telegraph Avenue north of Alcatraz Avenue | % | 8.8 | 1.3 | 6.7 | 10.7 | 7.8 to 9.7 |
| ramp share | onto freeway via Benvenue Avenue | % | 5.8 | 0.8 | 4.2 | 6.5 | 5.3 to 6.4 |
| ramp share | from freeway via College Avenue | % | 9.6 | 1.5 | 7.4 | 12.0 | 8.6 to 10.7 |
| ramp share | from freeway via Martin Street | % | 11.9 | 1.2 | 10.4 | 13.7 | 11.1 to 12.7 |
| ramp share | from freeway via Colby Street | % | 11.6 | 1.9 | 9.3 | 15.0 | 10.3 to 13.0 |
| ramp share | from freeway via Hillegass Avenue | % | 8.4 | 1.5 | 6.7 | 10.5 | 7.3 to 9.5 |
| ramp share | from freeway via Benvenue Avenue | % | 2.6 | 0.7 | 1.8 | 4.1 | 2.2 to 3.1 |
| corridor flow | Telegraph N median link flow | veh/h | 796.44 | 34.02 | 742.80 | 854.40 | 772.11 to 820.77 |
| corridor flow | Telegraph S median link flow | veh/h | 861.36 | 29.51 | 807.60 | 897.60 | 840.25 to 882.47 |
| corridor flow | College N median link flow | veh/h | 192.96 | 12.38 | 171.60 | 210.00 | 184.11 to 201.81 |
| corridor flow | College S median link flow | veh/h | 327.12 | 21.63 | 279.60 | 360.00 | 311.65 to 342.59 |
| corridor flow | Claremont N median link flow | veh/h | 385.44 | 21.19 | 358.80 | 415.20 | 370.28 to 400.60 |
| corridor flow | Claremont S median link flow | veh/h | 439.20 | 14.60 | 421.20 | 462.00 | 428.76 to 449.64 |
| corridor flow | Alcatraz E median link flow | veh/h | 458.52 | 23.18 | 422.40 | 488.40 | 441.94 to 475.10 |
| corridor flow | Alcatraz W median link flow | veh/h | 363.36 | 29.89 | 296.40 | 400.80 | 341.98 to 384.74 |
| corridor flow | Hillegass N median link flow | veh/h | 79.80 | 10.25 | 62.40 | 97.20 | 72.47 to 87.13 |
| corridor flow | Hillegass S median link flow | veh/h | 66.12 | 8.13 | 55.20 | 79.20 | 60.31 to 71.93 |
| corridor flow | Colby N median link flow | veh/h | 95.40 | 9.32 | 85.20 | 114.00 | 88.74 to 102.06 |
| corridor flow | Colby S median link flow | veh/h | 115.32 | 14.27 | 96.00 | 140.40 | 105.11 to 125.53 |
| corridor flow | Martin E median link flow | veh/h | 96.36 | 13.34 | 78.00 | 124.80 | 86.82 to 105.90 |
| corridor flow | Martin W median link flow | veh/h | 111.48 | 9.71 | 94.80 | 129.60 | 104.54 to 118.42 |

## Intent map: through cars by where they come from and where they are going

Through = neither trip end is in the study area. Groups are the approach groups of the area config (data/areas); a node that is not a gate takes the group of the nearest surface gate (ASSUMPTION). The arterial is the one a trip would use on the shortest free-flow path with the study area's residential and service streets closed, where that path runs on a boundary street near the study area.

Model figures are the mean of 10 seed(s), per hour of the run. Basis: OBSERVED = read from the resident volunteer count of Feb 25, 2025 or its headline shares; ASSUMPTION = inferred from those numbers or chosen.

### Colby Street NB

Observed (PM): 182 cars entered at the south end, 102 drove the whole street, 164 left it at Alcatraz Ave (131 left, 32 right, 1 straight), and 47% of the block's trips came from a freeway (the headline share). ASSUMPTION: freeway-origin cars that do not end along the street are 65 veh/h (the 82 freeway-origin trips on the block, 47% of 174, times the 182 / (182 + 47) of its cars that entered at the south end rather than joining on the way), spread over the 164 exits in proportion (0.40); the other through cars come from the Telegraph Ave and south-side approaches that feed the street's south end. Ranges: low = 131 (32) x 0.47 x 0.62 (the whole-street share of exits), high = 131 (32) x 0.47.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | OBSERVED turn count x ASSUMPTION share (131 left turns x 0.40) | 52 (38 to 62) | 38 | within |
| Telegraph Ave and south-side traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | ASSUMPTION: the through left-turners (131 x 0.62 = 81) that are not off-ramp traffic | 29 (19 to 43) | 29 | within |
| SR-24 off-ramp traffic using Colby St to reach College Ave and Berkeley (right at Alcatraz Ave) | OBSERVED turn count x ASSUMPTION share (32 right turns x 0.40) | 13 (9 to 15) | 4 | below |
| Telegraph Ave and south-side traffic using Colby St to reach College Ave and Berkeley | ASSUMPTION: the through right-turners (32 x 0.62 = 20) that are not off-ramp traffic | 7 (5 to 11) | 7 | within |
| Intents listed, together | | 101 (71 to 131) | 78 | |
| Other through cars (no intent listed) | | | 1 | |

Model through cars by origin and destination group (largest 12 of 24 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 37.9 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 9.3 | Claremont Avenue then College Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 6.3 | Telegraph Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 5.4 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 4.4 | Claremont Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 3.7 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 2.3 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 1.9 | none near the study area |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 1.7 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Emeryville and West Oakland streets (55th to 67th Streets) | 1.4 | Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 1.2 | SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 0.6 | SR-24 then Claremont Avenue then College Avenue |
| other pairs | | 2.3 | |

By the arterial these cars would otherwise use: Telegraph Avenue 57 veh/h; Claremont Avenue then College Avenue 10 veh/h; Claremont Avenue 6 veh/h; none near the study area 2 veh/h; SR-24 1 veh/h; SR-24 then Claremont Avenue then College Avenue 1 veh/h.

### Hillegass Avenue NB

Observed (PM): 94 cars entered at the south end, 48 drove the whole street, 109 left it at Alcatraz Ave (43 west, 54 east, 12 straight), and 47% of the block's trips came from a freeway. ASSUMPTION: freeway-origin through cars are 40 veh/h (52 freeway-origin trips times 94 / (94 + 29)), spread over the exits in proportion (0.37); the through share of exits is 48 / 109 = 0.44.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Hillegass Ave to reach Alcatraz Ave west and Telegraph Ave north | OBSERVED turn count x ASSUMPTION share (43 left turns x 0.37) | 16 (9 to 20) | 20 | within |
| SR-24 off-ramp traffic using Hillegass Ave to reach College Ave and Berkeley | OBSERVED turn count x ASSUMPTION share (54 right turns x 0.37) | 20 (11 to 25) | 22 | within |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach Alcatraz Ave west | ASSUMPTION: through exits (43 x 0.44) that are not off-ramp traffic | 3 (0 to 10) | 8 | within |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach College Ave and Berkeley | ASSUMPTION: through exits (54 x 0.44) that are not off-ramp traffic | 4 (0 to 13) | 17 | above |
| Intents listed, together | | 43 (20 to 68) | 67 | |
| Other through cars (no intent listed) | | | 2 | |

Model through cars by origin and destination group (largest 12 of 36 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 14.2 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 10.4 | SR-24 |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 9.7 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 5.6 | SR-24 then Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 4.6 | SR-24 then Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 3.9 | Claremont Avenue then College Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 2.7 | Telegraph Avenue |
| Telegraph Ave to the south (downtown Oakland) | College Ave from the north (Berkeley) | 2.1 | Telegraph Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | San Pablo Ave (Emeryville and West Oakland) | 1.8 | SR-24 |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Telegraph Ave from the north (Berkeley) | 1.6 | none near the study area |
| West Oakland to the southwest (Adeline St, Market St) | Claremont Ave and Tunnel Rd toward the hills | 1.5 | Claremont Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Ashby Ave from the west (Emeryville and I-80) | 1.4 | SR-24 then Telegraph Avenue |
| other pairs | | 9.2 | |

By the arterial these cars would otherwise use: Telegraph Avenue 31 veh/h; SR-24 13 veh/h; SR-24 then Claremont Avenue 6 veh/h; SR-24 then Claremont Avenue then College Avenue 5 veh/h; Claremont Avenue then College Avenue 4 veh/h; Claremont Avenue 4 veh/h.

### Hillegass Avenue SB

Observed (PM): 178 cars entered at the top (76 turned in from Alcatraz Ave west, 98 from the east, 4 came straight from the north), 79 drove the whole street, and 68% of the block's trips (109 veh/h) went to a freeway. ASSUMPTION: freeway-bound cars that did not join mid-street are 87 veh/h (109 x 178 / (178 + 44)), half of the 174 turn-ins; low = the whole-street share of the turn-ins (0.45), high = the freeway-bound share without the mid-street correction (0.63).

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Telegraph Ave, Alcatraz Ave west and West Berkeley traffic turning off Alcatraz Ave onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (76 turn-ins x 0.50) | 38 (34 to 48) | 14 | below |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (98 turn-ins x 0.50) | 49 (44 to 62) | 35 | below |
| Intents listed, together | | 87 (78 to 110) | 48 | |
| Other through cars (no intent listed) | | | 14 | |

Model through cars by origin and destination group (largest 12 of 26 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 16.6 | Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 13.2 | Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 13.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 4.9 | College Avenue then Claremont Avenue then SR-24 |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 2.9 | Alcatraz Avenue then College Avenue |
| Telegraph Ave from the north (Berkeley) | College Ave from the north (Berkeley) | 2.4 | College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 2.0 | Alcatraz Avenue then College Avenue |
| Ashby Ave from the west (Emeryville and I-80) | College Ave from the north (Berkeley) | 1.2 | Alcatraz Avenue then College Avenue |
| Emeryville and West Oakland streets (55th to 67th Streets) | College Ave from the north (Berkeley) | 1.2 | Alcatraz Avenue then College Avenue |
| San Pablo Ave (Emeryville and West Oakland) | College Ave from the north (Berkeley) | 1.1 | Alcatraz Avenue then College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 0.8 | Telegraph Avenue |
| West Berkeley (Sacramento St, MLK Jr Way, Milvia St, Carleton St) | College Ave from the north (Berkeley) | 0.6 | College Avenue |
| other pairs | | 2.4 | |

By the arterial these cars would otherwise use: Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 17 veh/h; Telegraph Avenue 14 veh/h; Claremont Avenue then SR-24 13 veh/h; Alcatraz Avenue then College Avenue 8 veh/h; College Avenue then Claremont Avenue then SR-24 5 veh/h; College Avenue 3 veh/h.

### Colby Street SB

Observed (PM): 139 cars entered at the top (76 from Alcatraz Ave west, 50 from the east, 13 from the north), 39 drove the whole street, 45% of the block's trips (72 veh/h) went to a freeway and 22% came by way of Telegraph Ave. ASSUMPTION: freeway-bound cars that did not join mid-street are 46 veh/h (72 x 139 / (139 + 79)), 0.365 of the 126 turn-ins; low = the whole-street share (0.31), high = the unadjusted freeway share (0.57). The Telegraph Ave cars are the 22% x 160 = 35 of the 76 west turn-ins.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Southbound Telegraph Ave traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (35 Telegraph Ave cars x 0.365) | 13 (11 to 20) | 16 | within |
| Alcatraz Ave west, Ashby Ave and West Berkeley traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (41 other west turn-ins x 0.365) | 15 (13 to 23) | 18 | within |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (50 east turn-ins x 0.365) | 18 (15 to 29) | 24 | within |
| Intents listed, together | | 46 (39 to 72) | 58 | |
| Other through cars (no intent listed) | | | 23 | |

Model through cars by origin and destination group (largest 12 of 41 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 22.1 | Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 13.3 | Telegraph Avenue |
| Shattuck Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 6.5 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | SR-13 Warren Freeway (via SR-24 east) | 4.3 | SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 3.8 | Telegraph Avenue |
| Ashby Ave from the west (Emeryville and I-80) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 3.7 | SR-24 |
| Telegraph Ave from the north (Berkeley) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 2.9 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 2.8 | Telegraph Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 2.5 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 2.4 | Alcatraz Avenue then College Avenue |
| Alcatraz Ave from the west (Emeryville side) | SR-13 Warren Freeway (via SR-24 east) | 2.0 | SR-24 |
| Emeryville and West Oakland streets (55th to 67th Streets) | College Ave from the north (Berkeley) | 1.8 | Alcatraz Avenue then College Avenue |
| other pairs | | 13.2 | |

By the arterial these cars would otherwise use: Telegraph Avenue 23 veh/h; Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 22 veh/h; SR-24 11 veh/h; none near the study area 9 veh/h; Alcatraz Avenue then College Avenue 7 veh/h; Alcatraz Avenue then Claremont Avenue 2 veh/h.

### Study area, all residential and service streets

Model: 401 through cars per hour.

Model through cars by origin and destination group (largest 12 of 93 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 55.7 | Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 46.8 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 38.8 | Claremont Avenue then College Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 25.9 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 25.2 | Claremont Avenue |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 15.2 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 13.3 | Claremont Avenue then SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 12.1 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 12.0 | Telegraph Avenue |
| Telegraph Ave from the north (Berkeley) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 11.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 10.5 | SR-24 |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 9.3 | Telegraph Avenue |
| other pairs | | 125.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 156 veh/h; Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 56 veh/h; Claremont Avenue 49 veh/h; Claremont Avenue then College Avenue 39 veh/h; SR-24 24 veh/h; none near the study area 18 veh/h.

By origin group: South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 86; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 76; SR-24 eastbound off-ramps (arriving from Oakland and I-980) 75; Telegraph Ave from the north (Berkeley) 44; Telegraph Ave to the south (downtown Oakland) 31; Ashby Ave from the west (Emeryville and I-80) 16; Claremont Ave and Tunnel Rd toward the hills 15; West Oakland to the southwest (Adeline St, Market St) 12; San Pablo Ave (Emeryville and West Oakland) 10; SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) 8.

By destination group: SR-24 westbound on-ramps (toward Oakland and I-980) 111; Telegraph Ave from the north (Berkeley) 100; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 46; Shattuck Ave from the north (Berkeley) 26; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 26; College Ave from the north (Berkeley) 24; Claremont Ave and Tunnel Rd toward the hills 22; Emeryville and West Oakland streets (55th to 67th Streets) 9; SR-24 eastbound on-ramps (toward the Caldecott Tunnel) 8; SR-13 Warren Freeway (via SR-24 east) 7.


Per-seed detail: `rockridge-am_peak-s1-seed1.md` (seed 1 in full).
