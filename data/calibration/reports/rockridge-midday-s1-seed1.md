# Calibration report: rockridge midday scale 1 seed 1 (60 min)

Offered demand 16210 veh/h x scale 1 = 16210 veh/h. Run took 14.1 s wall clock. Flow tables use the window after a 10 min warm-up; select-link and health figures cover the whole run from an empty network.

## Stability (design D4)

| Criterion | Threshold | Value | Result |
| --- | --- | --- | --- |
| Gridlock removals | 0 | 0 | pass |
| Backlog / spawned | < 2% | 0.0% (0 of 16306) | pass |
| Arterial mean speed (run) | > 4 m/s | 10.16 m/s (last 15 min 10.31) | pass |

Overall: **STABLE**. Mean trip delay 92 s, mean trip time 342 s, completed 16513, unroutable 0.

| t (min) | vehicles in network | backlog | completed | removals | arterial speed in interval (m/s) |
| --- | --- | --- | --- | --- | --- |
| 5 | 1687 | 1 | 1468 | 0 | 10.04 |
| 10 | 1649 | 1 | 2940 | 0 | 9.95 |
| 15 | 1547 | 0 | 4366 | 0 | 10.17 |
| 20 | 1541 | 1 | 5706 | 0 | 10.04 |
| 25 | 1616 | 0 | 7051 | 0 | 10.07 |
| 30 | 1570 | 0 | 8459 | 0 | 10.24 |
| 35 | 1526 | 0 | 9816 | 0 | 10.20 |
| 40 | 1588 | 0 | 11147 | 0 | 10.09 |
| 45 | 1549 | 0 | 12509 | 0 | 10.19 |
| 50 | 1557 | 1 | 13860 | 0 | 10.48 |
| 55 | 1529 | 1 | 15203 | 0 | 10.49 |
| 60 | 1554 | 0 | 16513 | 0 | 9.97 |
## Wandering (completed car trips)

Detour ratio = distance driven (link and movement lengths) over the shortest network distance from the trip's origin to its destination. Detour against the free-flow route uses the time-shortest route with no congestion and no noise, which is what a purposeful driver without live information would follow (it differs from the shortest distance when a faster, longer road exists). A switch is a change of the remaining route while en route. Loops: the same link twice or the same node three or more times. Reversals: a link followed by its reverse within 200 m. 'Study-area vehicle-miles' are miles driven on links inside the study area; the last column is the share of them driven by trips with a detour ratio above 1.3. Guided drivers re-evaluate their route every epoch; the others keep their departure route unless it is blocked.

| Trips | n | Switches per trip | With a switch | Mean detour | Median detour | Detour > 1.3 | Detour > 2 | Mean detour vs free-flow route | Vs free-flow route > 1.3 | Loops | Reversals | Study veh-miles | Of them by detour > 1.3 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| all trips | 15299 | 0.00 | 0.2% | 1.082 | 1.048 | 3.7% | 0.0% | 1.021 | 1.2% | 0.0% | 0.1% | 1542 | 6.1% |
| gate to gate | 5649 | 0.00 | 0.4% | 1.082 | 1.047 | 2.8% | 0.0% | 1.020 | 1.2% | 0.0% | 0.2% | 368 | 8.8% |
| with a local end | 9650 | 0.00 | 0.1% | 1.082 | 1.048 | 4.2% | 0.0% | 1.022 | 1.2% | 0.0% | 0.1% | 1174 | 5.3% |
| guided drivers | 6975 | 0.00 | 0.4% | 1.083 | 1.049 | 3.9% | 0.0% | 1.022 | 1.3% | 0.0% | 0.2% | 715 | 6.3% |
| other drivers | 8324 | 0.00 | 0.0% | 1.080 | 1.047 | 3.5% | 0.0% | 1.021 | 1.1% | 0.0% | 0.1% | 827 | 6.0% |

## Reported patterns (diagnostics; configured in the targets file under `patterns`)

(a) Trips between the surface gates on the north side of the ramps and the freeway mainline gates, and the local-street (residential and service links in the study area) vehicle-miles they drive. Share = of all completed trips' local-street vehicle-miles (272 miles). No observed counterpart exists for this quantity (the targets file has only the select-link shares above).

| Trips | n trips | Local-street veh-miles | Share of all local-street veh-miles |
| --- | --- | --- | --- |
| surface gates to the freeway | 731 | 26.2 | 10% |
| freeway to the surface gates | 983 | 22.3 | 8% |

(b) Corridor trips: completed trips from beyond one end of the corridor's study-area extent (the bypass street and its arterial together) to beyond the other end, within a lateral limit of the corridor, by direction. 'Bypass' = at least N blocks (links) on the bypass street; 'arterial' = fewer bypass blocks and at least N on the arterial; 'other' = neither (another street, the freeway or a short use); blocks are counted on the corridor's study-area links. No observed counterpart exists for these shares. The related observed values are in the select-link table above: northbound Hillegass Ave traffic rarely ends on College Ave (6%), 21 to 33% jogs to Benvenue Ave, and southbound freeway-bound drivers on College Ave commonly arrive via Ashby Ave and Benvenue Ave and jog to Hillegass Ave.

| Bypass | Arterial | N | Direction | Corridor trips | Bypass | Arterial | Other | Mean bypass blocks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hillegass Avenue | College Avenue | 3 | N | 937 | 3% | 12% | 85% | 0.1 |
| Hillegass Avenue | College Avenue | 3 | S | 1075 | 3% | 22% | 74% | 0.1 |

## Per-mode results

Offered: 16210 car veh/h; 105 bicycle flows (386/h); 2000 pedestrian flows (2644/h). Bicycle and pedestrian volumes are assumptions, not counts.

| Mode | In network | Completed | Mean time (s) | Other |
| --- | --- | --- | --- | --- |
| Car | 1554 | 16513 | 342 | |
| Bicycle | 18 | 363 | 161 | |
| Pedestrian | 341 | 2573 | 435 | mean crossing delay 6.7 s |

Vulnerable road users (surrogate indicators): pedestrian conflicts 316, bicycle conflicts 42, close passes 241, pedestrian injury severity mean 0.082 (AIS4+, 5992 supported of 5992 encounters), cyclist injury severity mean 0.092 (MAIS3+F, 366 supported of 957 encounters) (separate endpoints, never summed), mean vehicle speed at pedestrian encounters 4.53 m/s.


## Volunteer whole-street counts

Each car counts once when it passes the last stop line after driving the full directed corridor in order. The measurement window is 50.0 minutes. The last two columns describe trips that visited any corridor link during the full run.

| Corridor | Counted whole street (veh/h) | Modeled whole street (veh/h) | Used in fit | Through trips on any link (veh/h) | Freeway trips on any link (veh/h) |
| --- | --- | --- | --- | --- | --- |
| Hillegass Avenue NB | n/a | 34 | n/a | 67 | 82 |
| Colby Street NB | n/a | 43 | n/a | 91 | 74 |
| Hillegass Avenue SB | n/a | 30 | n/a | 75 | 59 |
| Colby Street SB | n/a | 38 | n/a | 94 | 94 |

## Intent map: through cars by where they come from and where they are going

Through = neither trip end is in the study area. Groups are the approach groups of the area config (data/areas); a node that is not a gate takes the group of the nearest surface gate (ASSUMPTION). The arterial is the one a trip would use on the shortest free-flow path with the study area's residential and service streets closed, where that path runs on a boundary street near the study area.

Model figures are the mean of 1 seed(s), per hour of the run. Basis: OBSERVED = read from the resident volunteer count of Feb 25, 2025 or its headline shares; ASSUMPTION = inferred from those numbers or chosen.

### Colby Street NB

Observed (PM): 182 cars entered at the south end, 102 drove the whole street, 164 left it at Alcatraz Ave (131 left, 32 right, 1 straight), and 47% of the block's trips came from a freeway (the headline share). ASSUMPTION: freeway-origin cars that do not end along the street are 65 veh/h (the 82 freeway-origin trips on the block, 47% of 174, times the 182 / (182 + 47) of its cars that entered at the south end rather than joining on the way), spread over the 164 exits in proportion (0.40); the other through cars come from the Telegraph Ave and south-side approaches that feed the street's south end. Ranges: low = 131 (32) x 0.47 x 0.62 (the whole-street share of exits), high = 131 (32) x 0.47.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | OBSERVED turn count x ASSUMPTION share (131 left turns x 0.40) | 52 (38 to 62) | 39 | within |
| Telegraph Ave and south-side traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | ASSUMPTION: the through left-turners (131 x 0.62 = 81) that are not off-ramp traffic | 29 (19 to 43) | 29 | within |
| SR-24 off-ramp traffic using Colby St to reach College Ave and Berkeley (right at Alcatraz Ave) | OBSERVED turn count x ASSUMPTION share (32 right turns x 0.40) | 13 (9 to 15) | 9 | within |
| Telegraph Ave and south-side traffic using Colby St to reach College Ave and Berkeley | ASSUMPTION: the through right-turners (32 x 0.62 = 20) that are not off-ramp traffic | 7 (5 to 11) | 10 | within |
| Intents listed, together | | 101 (71 to 131) | 87 | |
| Other through cars (no intent listed) | | | 4 | |

Model through cars by origin and destination group (largest 12 of 20 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 39.0 | Telegraph Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 10.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 7.0 | none near the study area |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 6.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 6.0 | SR-24 then Claremont Avenue then College Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 5.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 3.0 | College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 2.0 | College Avenue then Alcatraz Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 2.0 | SR-24 then Claremont Avenue then College Avenue |
| Alcatraz Ave from the west (Emeryville side) | College Ave from the north (Berkeley) | 1.0 | Alcatraz Avenue then College Avenue |
| San Pablo Ave (Emeryville and West Oakland) | College Ave from the north (Berkeley) | 1.0 | Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 1.0 | none near the study area |
| other pairs | | 8.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 62 veh/h; SR-24 then Claremont Avenue then College Avenue 8 veh/h; none near the study area 8 veh/h; Claremont Avenue 3 veh/h; College Avenue 3 veh/h; Claremont Avenue then College Avenue 2 veh/h.

### Hillegass Avenue NB

Observed (PM): 94 cars entered at the south end, 48 drove the whole street, 109 left it at Alcatraz Ave (43 west, 54 east, 12 straight), and 47% of the block's trips came from a freeway. ASSUMPTION: freeway-origin through cars are 40 veh/h (52 freeway-origin trips times 94 / (94 + 29)), spread over the exits in proportion (0.37); the through share of exits is 48 / 109 = 0.44.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Hillegass Ave to reach Alcatraz Ave west and Telegraph Ave north | OBSERVED turn count x ASSUMPTION share (43 left turns x 0.37) | 16 (9 to 20) | 14 | within |
| SR-24 off-ramp traffic using Hillegass Ave to reach College Ave and Berkeley | OBSERVED turn count x ASSUMPTION share (54 right turns x 0.37) | 20 (11 to 25) | 28 | above |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach Alcatraz Ave west | ASSUMPTION: through exits (43 x 0.44) that are not off-ramp traffic | 3 (0 to 10) | 10 | within |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach College Ave and Berkeley | ASSUMPTION: through exits (54 x 0.44) that are not off-ramp traffic | 4 (0 to 13) | 14 | above |
| Intents listed, together | | 43 (20 to 68) | 66 | |
| Other through cars (no intent listed) | | | 1 | |

Model through cars by origin and destination group (largest 12 of 20 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 15.0 | SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 11.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 5.0 | SR-24 then Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 4.0 | College Avenue then Alcatraz Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | Claremont Avenue then Alcatraz Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | SR-24 then Claremont Avenue |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | Claremont Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 3.0 | Telegraph Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 3.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | College Ave from the north (Berkeley) | 2.0 | Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Emeryville and West Oakland streets (55th to 67th Streets) | 2.0 | College Avenue then Alcatraz Avenue |
| Telegraph Ave to the south (downtown Oakland) | Claremont Ave and Tunnel Rd toward the hills | 2.0 | Claremont Avenue |
| other pairs | | 8.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 18 veh/h; SR-24 16 veh/h; Claremont Avenue 8 veh/h; College Avenue then Alcatraz Avenue 6 veh/h; Claremont Avenue then Alcatraz Avenue 5 veh/h; SR-24 then Claremont Avenue then College Avenue 5 veh/h.

### Hillegass Avenue SB

Observed (PM): 178 cars entered at the top (76 turned in from Alcatraz Ave west, 98 from the east, 4 came straight from the north), 79 drove the whole street, and 68% of the block's trips (109 veh/h) went to a freeway. ASSUMPTION: freeway-bound cars that did not join mid-street are 87 veh/h (109 x 178 / (178 + 44)), half of the 174 turn-ins; low = the whole-street share of the turn-ins (0.45), high = the freeway-bound share without the mid-street correction (0.63).

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Telegraph Ave, Alcatraz Ave west and West Berkeley traffic turning off Alcatraz Ave onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (76 turn-ins x 0.50) | 38 (34 to 48) | 19 | below |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (98 turn-ins x 0.50) | 49 (44 to 62) | 34 | below |
| Intents listed, together | | 87 (78 to 110) | 53 | |
| Other through cars (no intent listed) | | | 22 | |

Model through cars by origin and destination group (largest 12 of 14 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 19.0 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 17.0 | Claremont Avenue then SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 11.0 | Alcatraz Avenue then College Avenue |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 8.0 | College Avenue then Claremont Avenue then SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 7.0 | Claremont Avenue then SR-24 |
| Alcatraz Ave from the west (Emeryville side) | College Ave from the north (Berkeley) | 2.0 | Alcatraz Avenue then College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 2.0 | Claremont Avenue |
| West Berkeley (Sacramento St, MLK Jr Way, Milvia St, Carleton St) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 2.0 | Alcatraz Avenue then College Avenue |
| San Pablo Ave (Emeryville and West Oakland) | College Ave from the north (Berkeley) | 2.0 | Alcatraz Avenue then College Avenue |
| Alcatraz Ave from the west (Emeryville side) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 1.0 | Alcatraz Avenue then Claremont Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 1.0 | Telegraph Avenue |
| West Berkeley (Sacramento St, MLK Jr Way, Milvia St, Carleton St) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 1.0 | College Avenue |
| other pairs | | 2.0 | |

By the arterial these cars would otherwise use: Claremont Avenue then SR-24 24 veh/h; Telegraph Avenue 20 veh/h; Alcatraz Avenue then College Avenue 17 veh/h; College Avenue then Claremont Avenue then SR-24 8 veh/h; Claremont Avenue 3 veh/h; College Avenue 2 veh/h.

### Colby Street SB

Observed (PM): 139 cars entered at the top (76 from Alcatraz Ave west, 50 from the east, 13 from the north), 39 drove the whole street, 45% of the block's trips (72 veh/h) went to a freeway and 22% came by way of Telegraph Ave. ASSUMPTION: freeway-bound cars that did not join mid-street are 46 veh/h (72 x 139 / (139 + 79)), 0.365 of the 126 turn-ins; low = the whole-street share (0.31), high = the unadjusted freeway share (0.57). The Telegraph Ave cars are the 22% x 160 = 35 of the 76 west turn-ins.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Southbound Telegraph Ave traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (35 Telegraph Ave cars x 0.365) | 13 (11 to 20) | 16 | within |
| Alcatraz Ave west, Ashby Ave and West Berkeley traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (41 other west turn-ins x 0.365) | 15 (13 to 23) | 8 | below |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (50 east turn-ins x 0.365) | 18 (15 to 29) | 34 | above |
| Intents listed, together | | 46 (39 to 72) | 58 | |
| Other through cars (no intent listed) | | | 36 | |

Model through cars by origin and destination group (largest 12 of 22 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 15.0 | Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 15.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 14.0 | Alcatraz Avenue then College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 14.0 | Claremont Avenue then SR-24 |
| San Pablo Ave (Emeryville and West Oakland) | College Ave from the north (Berkeley) | 7.0 | Alcatraz Avenue then College Avenue |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 5.0 | College Avenue then Claremont Avenue then SR-24 |
| Claremont Ave and Tunnel Rd toward the hills | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | Claremont Avenue then Alcatraz Avenue then Telegraph Avenue |
| Shattuck Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 3.0 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | SR-13 Warren Freeway (via SR-24 east) | 2.0 | SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | West Oakland to the southwest (Adeline St, Market St) | 2.0 | Alcatraz Avenue then Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 2.0 | Telegraph Avenue |
| Alcatraz Ave from the west (Emeryville side) | College Ave from the north (Berkeley) | 1.0 | Alcatraz Avenue then College Avenue |
| other pairs | | 10.0 | |

By the arterial these cars would otherwise use: Claremont Avenue then SR-24 29 veh/h; Alcatraz Avenue then College Avenue 24 veh/h; Telegraph Avenue 17 veh/h; College Avenue then Claremont Avenue then SR-24 5 veh/h; SR-24 5 veh/h; Claremont Avenue then Alcatraz Avenue then Telegraph Avenue 4 veh/h.

### Study area, all residential and service streets

Model: 403 through cars per hour.

Model through cars by origin and destination group (largest 12 of 62 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 43.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 35.0 | Alcatraz Avenue then College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 34.0 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 27.0 | Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 27.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 23.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 16.0 | SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 15.0 | Telegraph Avenue |
| San Pablo Ave (Emeryville and West Oakland) | College Ave from the north (Berkeley) | 13.0 | Alcatraz Avenue then College Avenue |
| Emeryville and West Oakland streets (55th to 67th Streets) | College Ave from the north (Berkeley) | 13.0 | Claremont Avenue then College Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 11.0 | SR-24 then Claremont Avenue then College Avenue |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 10.0 | College Avenue then Claremont Avenue then SR-24 |
| other pairs | | 136.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 175 veh/h; Alcatraz Avenue then College Avenue 58 veh/h; Claremont Avenue then SR-24 27 veh/h; Claremont Avenue 23 veh/h; SR-24 23 veh/h; none near the study area 17 veh/h.

By origin group: SR-24 eastbound off-ramps (arriving from Oakland and I-980) 86; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 77; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 65; Claremont Ave and Tunnel Rd toward the hills 32; Telegraph Ave from the north (Berkeley) 31; Telegraph Ave to the south (downtown Oakland) 25; San Pablo Ave (Emeryville and West Oakland) 18; Emeryville and West Oakland streets (55th to 67th Streets) 17; West Oakland to the southwest (Adeline St, Market St) 14; College Ave from the north (Berkeley) 10.

By destination group: SR-24 westbound on-ramps (toward Oakland and I-980) 105; Telegraph Ave from the north (Berkeley) 66; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 61; College Ave from the north (Berkeley) 45; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 45; Claremont Ave and Tunnel Rd toward the hills 23; West Berkeley (Sacramento St, MLK Jr Way, Milvia St, Carleton St) 9; Alcatraz Ave from the west (Emeryville side) 8; Ashby Ave from the west (Emeryville and I-80) 8; Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) 7.


## Through cars by intent (cut-through intent view)

A through car is tallied once, under the first intent that fits it (the on-ramp on its planned route, the off-ramp it has driven, or the origin and destination groups of its trip), at the moment the through count counts it. Cars an hour over the run, the same window as the through-car figure (403 an hour).

| Intent | Basis | Cars an hour | Share |
| --- | --- | --- | --- |
| on-2853241697 | observed | 104 | 26% |
| Other on-ramps | assumed | 8 | 2% |
| off-52990846 | observed | 86 | 21% |
| Other off-ramps | assumed | 11 | 3% |
| Downtown, south and west Oakland traffic using side streets to reach Berkeley and Telegraph Ave north | assumed | 72 | 18% |
| Berkeley and Telegraph Ave north traffic using side streets to reach downtown, south and west Oakland | assumed | 46 | 11% |
| Oakland cross-town traffic (West Oakland, Broadway, Piedmont, Emeryville) using side streets near Claremont Ave and Telegraph Ave | assumed | 29 | 7% |
| Other (no intent listed) |  | 47 | 12% |

Intents listed cover 88% of through cars.


## Select-link shares: modeled vs observed (design D5: headline = freeway shares, tolerance +/-10 pp)

- Hillegass Avenue NB: 4 links (path Claremont Avenue -> Alcatraz Avenue (434 m)), 165 trips (155 completed)
- Colby Street NB: 8 links (path Claremont Avenue -> Alcatraz Avenue (680 m)), 178 trips (164 completed)
- Hillegass Avenue SB: 4 links (path Alcatraz Avenue -> Claremont Avenue (433 m)), 121 trips (110 completed)
- Colby Street SB: 8 links (path Alcatraz Avenue -> Claremont Avenue (680 m)), 186 trips (172 completed)

| Block | Side | Via | Observed | Modeled | Diff (pp) | n trips | Headline |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hillegass Avenue NB | from | freeway | 47% | 50% | +3 | 165 | within |
| Hillegass Avenue NB | to | Benvenue Avenue | 21% (PM 33%) | 7% | -14 | 165 |  |
| Hillegass Avenue NB | to | College Avenue | 6% | 16% | +10 | 165 |  |
| Hillegass Avenue NB | to | Alcatraz Avenue WB | 27% | 34% | +7 | 165 |  |
| Colby Street NB | from | freeway | 47% | 42% | -5 | 178 | within |
| Colby Street NB | to | Alcatraz Avenue WB | 48% | 58% | +10 | 178 |  |
| Colby Street NB | to | Telegraph Avenue | 25% | 42% | +17 | 178 |  |
| Colby Street NB | to | College Avenue | 3% | 10% | +7 | 178 |  |
| Hillegass Avenue SB | from | Alcatraz Avenue WB | 46% | 35% | -11 | 121 |  |
| Hillegass Avenue SB | from | Benvenue Avenue | 26% | 3% | -23 | 121 |  |
| Hillegass Avenue SB | from | College Avenue | 16% | 20% | +4 | 121 |  |
| Hillegass Avenue SB | to | freeway | 57% (PM 68%) | 49% | -8 | 121 | within |
| Colby Street SB | from | Alcatraz Avenue EB | 43% | 20% | -23 | 186 |  |
| Colby Street SB | from | Alcatraz Avenue WB | 46% | 27% | -19 | 186 |  |
| Colby Street SB | from | Telegraph Avenue | 22% | 19% | -3 | 186 |  |
| Colby Street SB | to | freeway | 45% | 51% | +6 | 186 | within |
| Colby Street SB | to | Forest Street | 34% | 9% | -25 | 186 |  |

Headline shares within tolerance: 4 of 4. Observed column uses the PM-peak share where one is given and the period is pm_peak. 'Via' shares are the fraction of select-link trips using that street before (from) or after (to) the block; freeway = origin / destination gate with a motorway-class link attached.

## Claremont ramps: streets used before the on-ramp / after the off-ramp

Observed shares are for traffic from/to the north only. 'Modeled' is over all trips on the ramps and any visit to the street (an upper bound for streets that serve both sides). 'Modeled, side' counts only trips whose surface end lies on the side of the ramp stated in the targets file (`freewayRamp.side`), and for a street with a qualifier ("north of X") only its links on that side of X.

| Direction | Via | Observed | Modeled | n ramp trips | Modeled, side | n side trips |
| --- | --- | --- | --- | --- | --- | --- |
| onto freeway | College Avenue | 16% | 19% | 474 | 22% | 389 |
| onto freeway | Hillegass Avenue | 12% | 13% | 474 | 16% | 389 |
| onto freeway | Martin Street | 10% | 13% | 474 | 15% | 389 |
| onto freeway | Colby Street | 8% | 16% | 474 | 19% | 389 |
| onto freeway | Telegraph Avenue north of Alcatraz Avenue | 8% | 11% | 474 | 11% | 389 |
| onto freeway | Benvenue Avenue | 5% | 5% | 474 | 6% | 389 |
| from freeway | College Avenue | 10% | 10% | 421 | 10% | 414 |
| from freeway | Martin Street | 10% | 17% | 421 | 18% | 414 |
| from freeway | Colby Street | 8% | 12% | 421 | 12% | 414 |
| from freeway | Hillegass Avenue | 5% | 8% | 421 | 8% | 414 |
| from freeway | Benvenue Avenue | 3% | 4% | 421 | 4% | 414 |

## Top 15 links by delay

| Link | Street | Class | Lanes | Len (m) | End node control | Delay (veh-h) | Stopped (veh-h) | Mean stopped veh | Flow (veh/h) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3395 | Ashby Avenue | Primary | 1 | 129 | signal | 4.26 | 3.22 | 3.2 | 502 |
| 498 | Sacramento Street | Tertiary | 3 | 48 | signal | 4.01 | 3.23 | 3.2 | 617 |
| 1037 | Sacramento Street | Tertiary | 3 | 40 | signal | 3.48 | 2.59 | 2.6 | 1171 |
| 755 | Market Street | Tertiary | 2 | 77 | signal | 3.47 | 3.00 | 3.0 | 379 |
| 1662 | 52nd Street | Secondary | 4 | 53 | signal | 3.33 | 2.45 | 2.5 | 818 |
| 1049 | Adeline Street | Secondary | 4 | 43 | signal | 3.20 | 2.63 | 2.6 | 618 |
| 460 | Sacramento Street | Tertiary | 2 | 104 | two_way_stop | 3.19 | 2.49 | 2.5 | 664 |
| 1055 | Stanford Avenue | Secondary | 3 | 68 | signal | 3.07 | 2.64 | 2.6 | 421 |
| 1763 | 51st Street | Secondary | 4 | 58 | signal | 3.05 | 2.48 | 2.5 | 491 |
| 2039 | Telegraph Avenue | Secondary | 3 | 50 | signal | 2.87 | 2.09 | 2.1 | 647 |
| 941 | Stanford Avenue | Secondary | 3 | 59 | signal | 2.79 | 2.25 | 2.3 | 449 |
| 1666 | 52nd Street | Secondary | 4 | 39 | signal | 2.76 | 2.45 | 2.4 | 347 |
| 1108 | Market Street | Secondary | 4 | 36 | signal | 2.71 | 2.07 | 2.1 | 1112 |
| 114 | San Pablo Avenue | Primary | 3 | 46 | signal | 2.67 | 2.10 | 2.1 | 415 |
| 1051 | Adeline Street | Secondary | 4 | 50 | signal | 2.65 | 2.29 | 2.3 | 480 |

## Top 15 nodes by blocked time

Blocked time = lane-head seconds waiting at the stop line without permission (signal red, conflict, stop sign or no downstream space).

| Node | Streets | Control | Gate | Blocked (lane-h) | of which no downstream space | Signal plan at end (cycle: greens) |
| --- | --- | --- | --- | --- | --- | --- |
| 680 | 52nd Street / Shattuck Avenue | signal |  | 3.92 | 0.03 | 110 s: 30/28/43 |
| 446 | Market Street / Stanford Avenue | signal |  | 3.70 | 0.06 | 75 s: 23/42 |
| 447 | Adeline Street / Alcatraz Avenue | signal |  | 3.49 | 0.02 | 75 s: 20/45 |
| 30 | 57th Street / Adeline Street / Market Street | signal |  | 3.12 | 0.02 | 75 s: 15/24/21 |
| 1406 | Ashby Avenue / Claremont Avenue | signal |  | 3.07 | 0.05 | 75 s: 30/15/15 |
| 185 | Alcatraz Avenue / Sacramento Street | signal |  | 2.56 | 0.03 | 75 s: 31/34 |
| 331 | 52nd Street / Martin Luther King Junior Way | signal |  | 2.46 | 0.02 | 75 s: 47/18 |
| 851 | Alcatraz Avenue / Telegraph Avenue | signal |  | 2.44 | 0.02 | 75 s: 42/23 |
| 1080 | 62nd Street / Claremont Avenue / College Avenue | signal |  | 2.41 | 0.03 | 75 s: 15/30/15 |
| 37 | San Pablo Avenue / Stanford Avenue | signal |  | 2.37 | 0.00 | 75 s: 20/45 |
| 713 | 51st Street / Telegraph Avenue | signal |  | 2.29 | 0.01 | 75 s: 43/22 |
| 944 | Ashby Avenue / Shattuck Avenue | signal |  | 2.10 | 0.01 | 75 s: 44/21 |
| 242 | Ashby Avenue / Martin Luther King Junior Way | signal |  | 2.05 | 0.00 | 75 s: 48/17 |
| 237 | Ashby Avenue / Sacramento Street | signal |  | 1.99 | 0.00 | 75 s: 45/20 |
| 1069 | Claremont Avenue / Colby Street / Forest Street | signal |  | 1.95 | 0.01 | 147 s: 69/10/53 |

Phases of the five most blocked signals (green s: approach links with their lanes, link ids in brackets):

- node 680: 30 s: 52nd Street 4L [1662]; 28 s: 52nd Street 4L [1666], 52nd Street 4L [1662]; 43 s: Shattuck Avenue 2L [1653], Shattuck Avenue 2L [1705]
- node 446: 23 s: Stanford Avenue 3L [941], Stanford Avenue 3L [1055]; 42 s: Market Street 4L [1108], Market Street 3L [1111]
- node 447: 20 s: Adeline Street 4L [1049], Adeline Street 4L [1051]; 45 s: Alcatraz Avenue 2L [1048], Alcatraz Avenue 2L [1133]
- node 30: 15 s: Adeline Street 1L [747], Adeline Street 1L [1030]; 24 s: Market Street 2L [755], Market Street 2L [1113]; 21 s: 57th Street 1L [44], 57th Street 1L [1151]
- node 1406: 30 s: Ashby Avenue 1L [3395], Ashby Avenue 2L [3426]; 15 s: Claremont Avenue 2L [4329]; 15 s: Claremont Avenue 3L [3447]

## Cars cleared from gridlock near and far (judged zone)

Judged zone: the study area, its bounding streets and the junctions on them, plus nodes within 200 m of it along the network (111 nodes, 329 links). A far clearing counts against the stability rule when its blocking chain (vehicles held at least 60 s by a full exit, at the 5 s snapshot before it) reaches a link in the zone.

| Buffer (m) | Near | Far | Far, chain reaches the zone | Judged |
| --- | --- | --- | --- | --- |
| 100.0 | 0 | 0 | 0 | 0 |
| 200.0 | 0 | 0 | 0 | 0 |
| 400.0 | 0 | 0 | 0 | 0 |

Entry backlog at the end of the run: 0 trips waiting at origins in the zone, of 0 in all.

| Bounding street | Links | Longest standing queue on one link (m) | Link (length m) | At (min) | Share of samples with a link full |
| --- | --- | --- | --- | --- | --- |
| Telegraph Avenue | 28 | 46.0 | 1604 (94.0) | 52.0 | 0.0 |
| Alcatraz Avenue | 14 | 65.0 | 4238 (84.0) | 22.3 | 0.0 |
| College Avenue | 6 | 59.0 | 2805 (102.0) | 57.8 | 0.0 |
| Claremont Avenue | 13 | 33.0 | 2776 (161.0) | 40.3 | 0.0 |
| CA 24 | 3 | 26.0 | 1945 (188.0) | 51.4 | 0.0 |

## Junction recovery

Policy `physical`. Node entries by cars and cyclists in the run: 515849 (settle interval 0). An admission is an entry the ordinary rule would have refused; head-seconds count the time a waiting head vehicle had the reason invoked, and the part of it in which it still could not enter. Courtesy and the yield fallback change priority only; under `physical` the conflict bypass never admits.

| Reason | Admissions per hour | Per 1,000 entries | Head-s invoked | Head-s blocked |
| --- | --- | --- | --- | --- |
| courtesy | 18.0 | 0.035 | 111 | 106 |
| yield fallback | 8.0 | 0.016 | 2 | 0 |
| conflict bypass | 0.0 | 0.000 | 0 | 0 |

Vehicles removed while held in a node by a full exit: 0 (0.0 per hour, included in the gridlock removals).

| Node | Streets | Control | Courtesy | Yield fallback | Conflict bypass | Held removals |
| --- | --- | --- | --- | --- | --- | --- |
| 141 | 63rd Street / Lowell Street / Market Street | two_way_stop | 4 | 1 | 0 | 0 |
| 168 | 62nd Street / Market Street | two_way_stop | 0 | 4 | 0 | 0 |
| 727 | 52nd Street | uncontrolled | 4 | 0 | 0 | 0 |
| 165 | Alcatraz Avenue / Baker Street | two_way_stop | 2 | 0 | 0 | 0 |
| 464 | 61st Street / Market Street | two_way_stop | 0 | 2 | 0 | 0 |
| 430 | Alcatraz Avenue / King Street | two_way_stop | 1 | 0 | 0 | 0 |
| 449 | Adeline Street / Fairview Street | two_way_stop | 1 | 0 | 0 | 0 |
| 460 | Alcatraz Avenue / Ellis Street | two_way_stop | 0 | 1 | 0 | 0 |
| 652 | 45th Street / Telegraph Avenue | uncontrolled | 1 | 0 | 0 | 0 |
| 666 | Hudson Street / Locksley Avenue | uncontrolled | 1 | 0 | 0 | 0 |

## Flow on key streets (veh/h per direction, study-area links of 40 m or more)

| Street | Direction of travel | Links | Median flow | Max flow |
| --- | --- | --- | --- | --- |
| Telegraph | N | 12 | 728 | 793 |
| Telegraph | S | 10 | 610 | 624 |
| College | N | 3 | 190 | 190 |
| College | S | 3 | 434 | 436 |
| Claremont | N | 6 | 259 | 440 |
| Claremont | S | 7 | 191 | 462 |
| Alcatraz | E | 6 | 334 | 359 |
| Alcatraz | W | 6 | 210 | 274 |
| Hillegass | N | 4 | 79 | 104 |
| Hillegass | S | 4 | 73 | 91 |
| Colby | N | 7 | 97 | 118 |
| Colby | S | 7 | 102 | 121 |
| Martin | E | 2 | 77 | 77 |
| Martin | W | 2 | 114 | 114 |

## Largest demand origins (offered, before scale)

| Node | Streets | Veh/h |
| --- | --- | --- |
| 602 | Grove Shafter Freeway | 2546 |
| 265 | Ashby Avenue | 781 |
| 943 | Telegraph Avenue / Ward Street | 770 |
| 1719 | Grove Shafter Freeway | 657 |
| 183 | San Pablo Avenue | 605 |
| 763 | Telegraph Avenue | 465 |
| 1672 | Warren Freeway | 408 |
| 275 | Market Street | 333 |
| 971 | Pleasant Valley Avenue | 300 |
| 974 | Broadway | 288 |
