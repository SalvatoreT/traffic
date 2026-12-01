# Calibration report: rockridge am_peak scale 1 seed 1 (60 min)

Offered demand 20126 veh/h x scale 1 = 20126 veh/h. Run took 10.3 s wall clock. Flow tables use the window after a 10 min warm-up; select-link and health figures cover the whole run from an empty network.

## Stability (design D4)

| Criterion | Threshold | Value | Result |
| --- | --- | --- | --- |
| Gridlock removals | 0 | 0 | pass |
| Backlog / spawned | < 2% | 0.2% (44 of 20104) | pass |
| Arterial mean speed (run) | > 4 m/s | 9.07 m/s (last 15 min 8.75) | pass |

Overall: **STABLE**. Mean trip delay 134 s, mean trip time 392 s, completed 20064, unroutable 0.

| t (min) | vehicles in network | backlog | completed | removals | arterial speed in interval (m/s) |
| --- | --- | --- | --- | --- | --- |
| 5 | 2188 | 7 | 1772 | 0 | 9.34 |
| 10 | 2139 | 3 | 3429 | 0 | 9.22 |
| 15 | 2085 | 19 | 5105 | 0 | 9.14 |
| 20 | 2148 | 18 | 6741 | 0 | 9.48 |
| 25 | 2113 | 41 | 8404 | 0 | 9.43 |
| 30 | 2270 | 26 | 10004 | 0 | 9.24 |
| 35 | 2264 | 13 | 11693 | 0 | 9.16 |
| 40 | 2351 | 14 | 13352 | 0 | 8.81 |
| 45 | 2280 | 18 | 15110 | 0 | 8.91 |
| 50 | 2238 | 15 | 16823 | 0 | 8.99 |
| 55 | 2257 | 14 | 18435 | 0 | 8.60 |
| 60 | 2347 | 44 | 20064 | 0 | 8.65 |
## Wandering (completed car trips)

Detour ratio = distance driven (link and movement lengths) over the shortest network distance from the trip's origin to its destination. Detour against the free-flow route uses the time-shortest route with no congestion and no noise, which is what a purposeful driver without live information would follow (it differs from the shortest distance when a faster, longer road exists). A switch is a change of the remaining route while en route. Loops: the same link twice or the same node three or more times. Reversals: a link followed by its reverse within 200 m. 'Study-area vehicle-miles' are miles driven on links inside the study area; the last column is the share of them driven by trips with a detour ratio above 1.3. Guided drivers re-evaluate their route every epoch; the others keep their departure route unless it is blocked.

| Trips | n | Switches per trip | With a switch | Mean detour | Median detour | Detour > 1.3 | Detour > 2 | Mean detour vs free-flow route | Vs free-flow route > 1.3 | Loops | Reversals | Study veh-miles | Of them by detour > 1.3 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| all trips | 18415 | 0.01 | 1.4% | 1.088 | 1.053 | 4.2% | 0.0% | 1.028 | 1.6% | 0.0% | 0.3% | 1946 | 6.5% |
| gate to gate | 6737 | 0.03 | 2.6% | 1.088 | 1.065 | 2.8% | 0.0% | 1.032 | 1.3% | 0.0% | 0.3% | 565 | 8.4% |
| with a local end | 11678 | 0.01 | 0.7% | 1.087 | 1.047 | 5.0% | 0.0% | 1.025 | 1.7% | 0.0% | 0.4% | 1381 | 5.7% |
| guided drivers | 8454 | 0.03 | 3.0% | 1.087 | 1.052 | 4.1% | 0.0% | 1.028 | 1.6% | 0.0% | 0.4% | 891 | 6.4% |
| other drivers | 9961 | 0.00 | 0.0% | 1.088 | 1.053 | 4.3% | 0.0% | 1.027 | 1.5% | 0.0% | 0.3% | 1055 | 6.6% |

## Reported patterns (diagnostics; configured in the targets file under `patterns`)

(a) Trips between the surface gates on the north side of the ramps and the freeway mainline gates, and the local-street (residential and service links in the study area) vehicle-miles they drive. Share = of all completed trips' local-street vehicle-miles (297 miles). No observed counterpart exists for this quantity (the targets file has only the select-link shares above).

| Trips | n trips | Local-street veh-miles | Share of all local-street veh-miles |
| --- | --- | --- | --- |
| surface gates to the freeway | 1361 | 18.9 | 6% |
| freeway to the surface gates | 1570 | 17.5 | 6% |

(b) Corridor trips: completed trips from beyond one end of the corridor's study-area extent (the bypass street and its arterial together) to beyond the other end, within a lateral limit of the corridor, by direction. 'Bypass' = at least N blocks (links) on the bypass street; 'arterial' = fewer bypass blocks and at least N on the arterial; 'other' = neither (another street, the freeway or a short use); blocks are counted on the corridor's study-area links. No observed counterpart exists for these shares. The related observed values are in the select-link table above: northbound Hillegass Ave traffic rarely ends on College Ave (6%), 21 to 33% jogs to Benvenue Ave, and southbound freeway-bound drivers on College Ave commonly arrive via Ashby Ave and Benvenue Ave and jog to Hillegass Ave.

| Bypass | Arterial | N | Direction | Corridor trips | Bypass | Arterial | Other | Mean bypass blocks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hillegass Avenue | College Avenue | 3 | N | 982 | 3% | 9% | 87% | 0.1 |
| Hillegass Avenue | College Avenue | 3 | S | 898 | 3% | 14% | 83% | 0.1 |

## Per-mode results

Offered: 20126 car veh/h; 497 bicycle flows (702/h); 2000 pedestrian flows (2228/h). Bicycle and pedestrian volumes are assumptions, not counts.

| Mode | In network | Completed | Mean time (s) | Other |
| --- | --- | --- | --- | --- |
| Car | 2347 | 20064 | 392 | |
| Bicycle | 51 | 730 | 248 | |
| Pedestrian | 289 | 2201 | 448 | mean crossing delay 7.4 s |

Vulnerable road users (surrogate indicators): pedestrian conflicts 304, bicycle conflicts 138, close passes 673, pedestrian injury severity mean 0.083 (AIS4+, 6307 supported of 6307 encounters), cyclist injury severity mean 0.080 (MAIS3+F, 1382 supported of 3316 encounters) (separate endpoints, never summed), mean vehicle speed at pedestrian encounters 4.59 m/s.


## Volunteer whole-street counts

Each car counts once when it passes the last stop line after driving the full directed corridor in order. The measurement window is 50.0 minutes. The last two columns describe trips that visited any corridor link during the full run.

| Corridor | Counted whole street (veh/h) | Modeled whole street (veh/h) | Used in fit | Through trips on any link (veh/h) | Freeway trips on any link (veh/h) |
| --- | --- | --- | --- | --- | --- |
| Hillegass Avenue NB | 34 | 38 | yes | 65 | 55 |
| Colby Street NB | 33 | 42 | yes | 74 | 75 |
| Hillegass Avenue SB | 36 | 28 | yes | 58 | 72 |
| Colby Street SB | 46 | 43 | yes | 79 | 122 |

## Intent map: through cars by where they come from and where they are going

Through = neither trip end is in the study area. Groups are the approach groups of the area config (data/areas); a node that is not a gate takes the group of the nearest surface gate (ASSUMPTION). The arterial is the one a trip would use on the shortest free-flow path with the study area's residential and service streets closed, where that path runs on a boundary street near the study area.

Model figures are the mean of 1 seed(s), per hour of the run. Basis: OBSERVED = read from the resident volunteer count of Feb 25, 2025 or its headline shares; ASSUMPTION = inferred from those numbers or chosen.

### Colby Street NB

Observed (PM): 182 cars entered at the south end, 102 drove the whole street, 164 left it at Alcatraz Ave (131 left, 32 right, 1 straight), and 47% of the block's trips came from a freeway (the headline share). ASSUMPTION: freeway-origin cars that do not end along the street are 65 veh/h (the 82 freeway-origin trips on the block, 47% of 174, times the 182 / (182 + 47) of its cars that entered at the south end rather than joining on the way), spread over the 164 exits in proportion (0.40); the other through cars come from the Telegraph Ave and south-side approaches that feed the street's south end. Ranges: low = 131 (32) x 0.47 x 0.62 (the whole-street share of exits), high = 131 (32) x 0.47.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | OBSERVED turn count x ASSUMPTION share (131 left turns x 0.40) | 52 (38 to 62) | 31 | below |
| Telegraph Ave and south-side traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | ASSUMPTION: the through left-turners (131 x 0.62 = 81) that are not off-ramp traffic | 29 (19 to 43) | 30 | within |
| SR-24 off-ramp traffic using Colby St to reach College Ave and Berkeley (right at Alcatraz Ave) | OBSERVED turn count x ASSUMPTION share (32 right turns x 0.40) | 13 (9 to 15) | 6 | below |
| Telegraph Ave and south-side traffic using Colby St to reach College Ave and Berkeley | ASSUMPTION: the through right-turners (32 x 0.62 = 20) that are not off-ramp traffic | 7 (5 to 11) | 6 | within |
| Intents listed, together | | 101 (71 to 131) | 73 | |
| Other through cars (no intent listed) | | | 1 | |

Model through cars by origin and destination group (largest 12 of 14 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 31.0 | Telegraph Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 10.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 8.0 | Claremont Avenue then College Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 5.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 3.0 | Claremont Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Emeryville and West Oakland streets (55th to 67th Streets) | 3.0 | Claremont Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 3.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 2.0 | none near the study area |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | San Pablo Ave (Emeryville and West Oakland) | 1.0 | College Avenue then Claremont Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 1.0 | none near the study area |
| West Oakland to the southwest (Adeline St, Market St) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 1.0 | Telegraph Avenue then SR-24 |
| other pairs | | 2.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 54 veh/h; Claremont Avenue then College Avenue 8 veh/h; Claremont Avenue 6 veh/h; none near the study area 3 veh/h; College Avenue then Claremont Avenue 1 veh/h; SR-24 then Claremont Avenue then College Avenue 1 veh/h.

### Hillegass Avenue NB

Observed (PM): 94 cars entered at the south end, 48 drove the whole street, 109 left it at Alcatraz Ave (43 west, 54 east, 12 straight), and 47% of the block's trips came from a freeway. ASSUMPTION: freeway-origin through cars are 40 veh/h (52 freeway-origin trips times 94 / (94 + 29)), spread over the exits in proportion (0.37); the through share of exits is 48 / 109 = 0.44.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Hillegass Ave to reach Alcatraz Ave west and Telegraph Ave north | OBSERVED turn count x ASSUMPTION share (43 left turns x 0.37) | 16 (9 to 20) | 20 | within |
| SR-24 off-ramp traffic using Hillegass Ave to reach College Ave and Berkeley | OBSERVED turn count x ASSUMPTION share (54 right turns x 0.37) | 20 (11 to 25) | 18 | within |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach Alcatraz Ave west | ASSUMPTION: through exits (43 x 0.44) that are not off-ramp traffic | 3 (0 to 10) | 8 | within |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach College Ave and Berkeley | ASSUMPTION: through exits (54 x 0.44) that are not off-ramp traffic | 4 (0 to 13) | 18 | above |
| Intents listed, together | | 43 (20 to 68) | 64 | |
| Other through cars (no intent listed) | | | 1 | |

Model through cars by origin and destination group (largest 12 of 17 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 15.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 13.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 7.0 | SR-24 then Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 6.0 | SR-24 |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | San Pablo Ave (Emeryville and West Oakland) | 5.0 | SR-24 |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 3.0 | Claremont Avenue then College Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 3.0 | SR-24 then Claremont Avenue then College Avenue |
| West Oakland to the southwest (Adeline St, Market St) | Telegraph Ave from the north (Berkeley) | 2.0 | Telegraph Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Ashby Ave from the west (Emeryville and I-80) | 2.0 | SR-24 then Telegraph Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 2.0 | none near the study area |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 1.0 | none near the study area |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 1.0 | Claremont Avenue |
| other pairs | | 5.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 32 veh/h; SR-24 11 veh/h; SR-24 then Claremont Avenue 7 veh/h; Claremont Avenue then College Avenue 3 veh/h; SR-24 then Claremont Avenue then College Avenue 3 veh/h; none near the study area 3 veh/h.

### Hillegass Avenue SB

Observed (PM): 178 cars entered at the top (76 turned in from Alcatraz Ave west, 98 from the east, 4 came straight from the north), 79 drove the whole street, and 68% of the block's trips (109 veh/h) went to a freeway. ASSUMPTION: freeway-bound cars that did not join mid-street are 87 veh/h (109 x 178 / (178 + 44)), half of the 174 turn-ins; low = the whole-street share of the turn-ins (0.45), high = the freeway-bound share without the mid-street correction (0.63).

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Telegraph Ave, Alcatraz Ave west and West Berkeley traffic turning off Alcatraz Ave onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (76 turn-ins x 0.50) | 38 (34 to 48) | 8 | below |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (98 turn-ins x 0.50) | 49 (44 to 62) | 40 | below |
| Intents listed, together | | 87 (78 to 110) | 48 | |
| Other through cars (no intent listed) | | | 10 | |

Model through cars by origin and destination group (largest 12 of 9 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 18.0 | Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 16.0 | Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 8.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 6.0 | College Avenue then Claremont Avenue then SR-24 |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 3.0 | Alcatraz Avenue then College Avenue |
| Emeryville and West Oakland streets (55th to 67th Streets) | College Ave from the north (Berkeley) | 3.0 | Alcatraz Avenue then College Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 2.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | San Pablo Ave (Emeryville and West Oakland) | 1.0 | College Avenue then Claremont Avenue |
| San Pablo Ave (Emeryville and West Oakland) | College Ave from the north (Berkeley) | 1.0 | Alcatraz Avenue then College Avenue |

By the arterial these cars would otherwise use: Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 18 veh/h; Claremont Avenue then SR-24 16 veh/h; Telegraph Avenue 10 veh/h; Alcatraz Avenue then College Avenue 7 veh/h; College Avenue then Claremont Avenue then SR-24 6 veh/h; College Avenue then Claremont Avenue 1 veh/h.

### Colby Street SB

Observed (PM): 139 cars entered at the top (76 from Alcatraz Ave west, 50 from the east, 13 from the north), 39 drove the whole street, 45% of the block's trips (72 veh/h) went to a freeway and 22% came by way of Telegraph Ave. ASSUMPTION: freeway-bound cars that did not join mid-street are 46 veh/h (72 x 139 / (139 + 79)), 0.365 of the 126 turn-ins; low = the whole-street share (0.31), high = the unadjusted freeway share (0.57). The Telegraph Ave cars are the 22% x 160 = 35 of the 76 west turn-ins.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Southbound Telegraph Ave traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (35 Telegraph Ave cars x 0.365) | 13 (11 to 20) | 14 | within |
| Alcatraz Ave west, Ashby Ave and West Berkeley traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (41 other west turn-ins x 0.365) | 15 (13 to 23) | 15 | within |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (50 east turn-ins x 0.365) | 18 (15 to 29) | 27 | within |
| Intents listed, together | | 46 (39 to 72) | 56 | |
| Other through cars (no intent listed) | | | 23 | |

Model through cars by origin and destination group (largest 12 of 18 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 23.0 | Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 13.0 | Telegraph Avenue |
| Ashby Ave from the west (Emeryville and I-80) | SR-13 Warren Freeway (via SR-24 east) | 7.0 | SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 6.0 | Telegraph Avenue |
| Telegraph Ave from the north (Berkeley) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 5.0 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 4.0 | Claremont Avenue then SR-24 |
| Shattuck Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 4.0 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 3.0 | Alcatraz Avenue then College Avenue |
| Telegraph Ave from the north (Berkeley) | College Ave from the north (Berkeley) | 3.0 | College Avenue |
| Alcatraz Ave from the west (Emeryville side) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 2.0 | SR-24 |
| Ashby Ave from the west (Emeryville and I-80) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 2.0 | SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 1.0 | Telegraph Avenue |
| other pairs | | 6.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 25 veh/h; Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 23 veh/h; SR-24 11 veh/h; Alcatraz Avenue then College Avenue 6 veh/h; none near the study area 5 veh/h; Claremont Avenue then SR-24 4 veh/h.

### Study area, all residential and service streets

Model: 394 through cars per hour.

Model through cars by origin and destination group (largest 12 of 46 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 61.0 | Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 40.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 36.0 | Claremont Avenue then College Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 23.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 22.0 | Claremont Avenue |
| Telegraph Ave from the north (Berkeley) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 20.0 | Telegraph Avenue |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 18.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 17.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 17.0 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 16.0 | Claremont Avenue then SR-24 |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Emeryville and West Oakland streets (55th to 67th Streets) | 10.0 | Claremont Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 10.0 | Telegraph Avenue |
| other pairs | | 104.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 164 veh/h; Alcatraz Avenue then College Avenue then Claremont Avenue then SR-24 61 veh/h; Claremont Avenue 41 veh/h; Claremont Avenue then College Avenue 36 veh/h; SR-24 22 veh/h; Claremont Avenue then SR-24 16 veh/h.

By origin group: Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 82; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 82; SR-24 eastbound off-ramps (arriving from Oakland and I-980) 66; Telegraph Ave from the north (Berkeley) 47; Telegraph Ave to the south (downtown Oakland) 30; Claremont Ave and Tunnel Rd toward the hills 16; Ashby Ave from the west (Emeryville and I-80) 15; West Oakland to the southwest (Adeline St, Market St) 13; SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) 10; Emeryville and West Oakland streets (55th to 67th Streets) 10.

By destination group: SR-24 westbound on-ramps (toward Oakland and I-980) 112; Telegraph Ave from the north (Berkeley) 91; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 55; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 38; Shattuck Ave from the north (Berkeley) 22; Claremont Ave and Tunnel Rd toward the hills 19; College Ave from the north (Berkeley) 15; Emeryville and West Oakland streets (55th to 67th Streets) 10; SR-13 Warren Freeway (via SR-24 east) 7; San Pablo Ave (Emeryville and West Oakland) 6.


## Through cars by intent (cut-through intent view)

A through car is tallied once, under the first intent that fits it (the on-ramp on its planned route, the off-ramp it has driven, or the origin and destination groups of its trip), at the moment the through count counts it. Cars an hour over the run, the same window as the through-car figure (396 an hour).

| Intent | Basis | Cars an hour | Share |
| --- | --- | --- | --- |
| on-2853241697 | observed | 110 | 28% |
| Other on-ramps | assumed | 13 | 3% |
| off-52990846 | observed | 67 | 17% |
| Other off-ramps | assumed | 10 | 3% |
| Downtown, south and west Oakland traffic using side streets to reach Berkeley and Telegraph Ave north | assumed | 104 | 26% |
| Berkeley and Telegraph Ave north traffic using side streets to reach downtown, south and west Oakland | assumed | 40 | 10% |
| Oakland cross-town traffic (West Oakland, Broadway, Piedmont, Emeryville) using side streets near Claremont Ave and Telegraph Ave | assumed | 22 | 6% |
| Other (no intent listed) |  | 30 | 8% |

Intents listed cover 92% of through cars.


## Select-link shares: modeled vs observed (design D5: headline = freeway shares, tolerance +/-10 pp)

- Hillegass Avenue NB: 4 links (path Claremont Avenue -> Alcatraz Avenue (434 m)), 132 trips (126 completed)
- Colby Street NB: 8 links (path Claremont Avenue -> Alcatraz Avenue (680 m)), 156 trips (145 completed)
- Hillegass Avenue SB: 4 links (path Alcatraz Avenue -> Claremont Avenue (433 m)), 112 trips (103 completed)
- Colby Street SB: 8 links (path Alcatraz Avenue -> Claremont Avenue (680 m)), 242 trips (229 completed)

| Block | Side | Via | Observed | Modeled | Diff (pp) | n trips | Headline |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hillegass Avenue NB | from | freeway | 47% | 42% | -5 | 132 | within |
| Hillegass Avenue NB | to | Benvenue Avenue | 21% (PM 33%) | 2% | -19 | 132 |  |
| Hillegass Avenue NB | to | College Avenue | 6% | 21% | +15 | 132 |  |
| Hillegass Avenue NB | to | Alcatraz Avenue WB | 27% | 35% | +8 | 132 |  |
| Colby Street NB | from | freeway | 47% | 48% | +1 | 156 | within |
| Colby Street NB | to | Alcatraz Avenue WB | 48% | 54% | +6 | 156 |  |
| Colby Street NB | to | Telegraph Avenue | 25% | 45% | +20 | 156 |  |
| Colby Street NB | to | College Avenue | 3% | 1% | -2 | 156 |  |
| Hillegass Avenue SB | from | Alcatraz Avenue WB | 46% | 29% | -17 | 112 |  |
| Hillegass Avenue SB | from | Benvenue Avenue | 26% | 10% | -16 | 112 |  |
| Hillegass Avenue SB | from | College Avenue | 16% | 12% | -4 | 112 |  |
| Hillegass Avenue SB | to | freeway | 57% (PM 68%) | 64% | +7 | 112 | within |
| Colby Street SB | from | Alcatraz Avenue EB | 43% | 21% | -22 | 242 |  |
| Colby Street SB | from | Alcatraz Avenue WB | 46% | 14% | -32 | 242 |  |
| Colby Street SB | from | Telegraph Avenue | 22% | 14% | -8 | 242 |  |
| Colby Street SB | to | freeway | 45% | 50% | +5 | 242 | within |
| Colby Street SB | to | Forest Street | 34% | 14% | -20 | 242 |  |

Headline shares within tolerance: 4 of 4. Observed column uses the PM-peak share where one is given and the period is pm_peak. 'Via' shares are the fraction of select-link trips using that street before (from) or after (to) the block; freeway = origin / destination gate with a motorway-class link attached.

## Claremont ramps: streets used before the on-ramp / after the off-ramp

Observed shares are for traffic from/to the north only. 'Modeled' is over all trips on the ramps and any visit to the street (an upper bound for streets that serve both sides). 'Modeled, side' counts only trips whose surface end lies on the side of the ramp stated in the targets file (`freewayRamp.side`), and for a street with a qualifier ("north of X") only its links on that side of X.

| Direction | Via | Observed | Modeled | n ramp trips | Modeled, side | n side trips |
| --- | --- | --- | --- | --- | --- | --- |
| onto freeway | College Avenue | 16% | 16% | 600 | 18% | 535 |
| onto freeway | Hillegass Avenue | 12% | 14% | 600 | 15% | 535 |
| onto freeway | Martin Street | 10% | 17% | 600 | 18% | 535 |
| onto freeway | Colby Street | 8% | 16% | 600 | 18% | 535 |
| onto freeway | Telegraph Avenue north of Alcatraz Avenue | 8% | 8% | 600 | 7% | 535 |
| onto freeway | Benvenue Avenue | 5% | 6% | 600 | 7% | 535 |
| from freeway | College Avenue | 10% | 11% | 565 | 11% | 553 |
| from freeway | Martin Street | 10% | 11% | 565 | 11% | 553 |
| from freeway | Colby Street | 8% | 10% | 565 | 10% | 553 |
| from freeway | Hillegass Avenue | 5% | 7% | 565 | 7% | 553 |
| from freeway | Benvenue Avenue | 3% | 2% | 565 | 3% | 553 |

## Top 15 links by delay

| Link | Street | Class | Lanes | Len (m) | End node control | Delay (veh-h) | Stopped (veh-h) | Mean stopped veh | Flow (veh/h) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4175 | (unnamed) | Motorway | 2 | 142 | uncontrolled | 13.08 | 2.28 | 2.3 | 1508 |
| 3434 | Claremont Avenue | Secondary | 1 | 93 | all_way_stop | 8.80 | 5.60 | 5.6 | 502 |
| 834 | Martin Luther King Junior Way | Secondary | 4 | 49 | signal | 8.33 | 6.47 | 6.5 | 1298 |
| 1666 | 52nd Street | Secondary | 4 | 39 | signal | 8.31 | 7.27 | 7.3 | 876 |
| 3395 | Ashby Avenue | Primary | 1 | 129 | signal | 7.90 | 6.32 | 6.3 | 506 |
| 4398 | Ashby Avenue | Primary | 2 | 96 | uncontrolled | 7.77 | 5.70 | 5.7 | 804 |
| 764 | Martin Luther King Junior Way | Secondary | 4 | 48 | signal | 7.70 | 6.36 | 6.4 | 1295 |
| 2998 | College Avenue | Tertiary | 1 | 161 | signal | 7.25 | 6.33 | 6.3 | 204 |
| 1662 | 52nd Street | Secondary | 4 | 53 | signal | 6.32 | 4.81 | 4.8 | 1160 |
| 755 | Market Street | Tertiary | 2 | 77 | signal | 6.03 | 4.91 | 4.9 | 751 |
| 460 | Sacramento Street | Tertiary | 2 | 104 | two_way_stop | 5.71 | 4.85 | 4.9 | 338 |
| 4337 | Claremont Avenue | Secondary | 1 | 68 | uncontrolled | 5.41 | 3.79 | 3.8 | 492 |
| 3363 | Tunnel Road | Primary | 1 | 152 | two_way_stop | 5.32 | 2.79 | 2.8 | 890 |
| 3344 | Domingo Avenue | Residential | 1 | 110 | signal | 5.22 | 4.04 | 4.0 | 359 |
| 3432 | Claremont Avenue | Secondary | 1 | 82 | two_way_stop | 5.02 | 4.56 | 4.6 | 103 |

## Top 15 nodes by blocked time

Blocked time = lane-head seconds waiting at the stop line without permission (signal red, conflict, stop sign or no downstream space).

| Node | Streets | Control | Gate | Blocked (lane-h) | of which no downstream space | Signal plan at end (cycle: greens) |
| --- | --- | --- | --- | --- | --- | --- |
| 680 | 52nd Street / Shattuck Avenue | signal |  | 5.18 | 0.07 | 90 s: 18/19/42 |
| 447 | Adeline Street / Alcatraz Avenue | signal |  | 3.96 | 0.04 | 75 s: 17/48 |
| 1406 | Ashby Avenue / Claremont Avenue | signal |  | 3.91 | 0.22 | 75 s: 30/15/15 |
| 446 | Market Street / Stanford Avenue | signal |  | 3.84 | 0.12 | 75 s: 15/50 |
| 30 | 57th Street / Adeline Street / Market Street | signal |  | 3.74 | 0.04 | 75 s: 15/21/24 |
| 332 | 55th Street / Martin Luther King Junior Way | signal |  | 3.74 | 0.04 | 75 s: 29/36 |
| 331 | 52nd Street / Martin Luther King Junior Way | signal |  | 3.34 | 0.03 | 75 s: 48/17 |
| 851 | Alcatraz Avenue / Telegraph Avenue | signal |  | 2.70 | 0.04 | 75 s: 40/25 |
| 1220 | Ashby Avenue / College Avenue | signal |  | 2.64 | 0.06 | 75 s: 43/22 |
| 37 | San Pablo Avenue / Stanford Avenue | signal |  | 2.52 | 0.00 | 75 s: 20/45 |
| 713 | 51st Street / Telegraph Avenue | signal |  | 2.42 | 0.02 | 75 s: 27/38 |
| 501 | Alcatraz Avenue / Shattuck Avenue | signal |  | 2.39 | 0.04 | 75 s: 27/38 |
| 185 | Alcatraz Avenue / Sacramento Street | signal |  | 2.37 | 0.04 | 75 s: 27/38 |
| 1373 | Ashby Avenue / Domingo Avenue / Tunnel Road | signal |  | 2.32 | 0.12 | 75 s: 34/31 |
| 237 | Ashby Avenue / Sacramento Street | signal |  | 2.28 | 0.01 | 75 s: 50/15 |

Phases of the five most blocked signals (green s: approach links with their lanes, link ids in brackets):

- node 680: 18 s: 52nd Street 4L [1662]; 19 s: 52nd Street 4L [1666], 52nd Street 4L [1662]; 42 s: Shattuck Avenue 2L [1653], Shattuck Avenue 2L [1705]
- node 447: 17 s: Adeline Street 4L [1049], Adeline Street 4L [1051]; 48 s: Alcatraz Avenue 2L [1048], Alcatraz Avenue 2L [1133]
- node 1406: 30 s: Ashby Avenue 1L [3395], Ashby Avenue 2L [3426]; 15 s: Claremont Avenue 2L [4329]; 15 s: Claremont Avenue 3L [3447]
- node 446: 15 s: Stanford Avenue 3L [941], Stanford Avenue 3L [1055]; 50 s: Market Street 4L [1108], Market Street 3L [1111]
- node 30: 15 s: Adeline Street 1L [747], Adeline Street 1L [1030]; 21 s: Market Street 2L [755], Market Street 2L [1113]; 24 s: 57th Street 1L [44], 57th Street 1L [1151]

## Cars cleared from gridlock near and far (judged zone)

Judged zone: the study area, its bounding streets and the junctions on them, plus nodes within 200 m of it along the network (111 nodes, 329 links). A far clearing counts against the stability rule when its blocking chain (vehicles held at least 60 s by a full exit, at the 5 s snapshot before it) reaches a link in the zone.

| Buffer (m) | Near | Far | Far, chain reaches the zone | Judged |
| --- | --- | --- | --- | --- |
| 100.0 | 0 | 0 | 0 | 0 |
| 200.0 | 0 | 0 | 0 | 0 |
| 400.0 | 0 | 0 | 0 | 0 |

Entry backlog at the end of the run: 0 trips waiting at origins in the zone, of 44 in all.

| Bounding street | Links | Longest standing queue on one link (m) | Link (length m) | At (min) | Share of samples with a link full |
| --- | --- | --- | --- | --- | --- |
| Telegraph Avenue | 28 | 55.0 | 1979 (81.0) | 14.0 | 0.0 |
| Alcatraz Avenue | 14 | 52.0 | 4238 (84.0) | 45.9 | 0.0 |
| College Avenue | 6 | 59.0 | 2805 (102.0) | 35.4 | 0.0 |
| Claremont Avenue | 13 | 46.0 | 2776 (161.0) | 48.0 | 0.0 |
| CA 24 | 3 | 36.0 | 1945 (188.0) | 48.9 | 0.0 |

## Junction recovery

Policy `physical`. Node entries by cars and cyclists in the run: 650604 (settle interval 0). An admission is an entry the ordinary rule would have refused; head-seconds count the time a waiting head vehicle had the reason invoked, and the part of it in which it still could not enter. Courtesy and the yield fallback change priority only; under `physical` the conflict bypass never admits.

| Reason | Admissions per hour | Per 1,000 entries | Head-s invoked | Head-s blocked |
| --- | --- | --- | --- | --- |
| courtesy | 114.0 | 0.175 | 392 | 356 |
| yield fallback | 44.0 | 0.068 | 12 | 0 |
| conflict bypass | 0.0 | 0.000 | 0 | 0 |

Vehicles removed while held in a node by a full exit: 0 (0.0 per hour, included in the gridlock removals).

| Node | Streets | Control | Courtesy | Yield fallback | Conflict bypass | Held removals |
| --- | --- | --- | --- | --- | --- | --- |
| 1429 | Claremont Avenue / Claremont Boulevard | two_way_stop | 23 | 1 | 0 | 0 |
| 1399 | Bridge Road / Tunnel Road | two_way_stop | 6 | 4 | 0 | 0 |
| 457 | Alcatraz Avenue / California Street | two_way_stop | 2 | 6 | 0 | 0 |
| 727 | 52nd Street | uncontrolled | 6 | 1 | 0 | 0 |
| 1405 | Claremont Boulevard / Russell Street | two_way_stop | 7 | 0 | 0 | 0 |
| 1425 | Ashby Avenue | uncontrolled | 7 | 0 | 0 | 0 |
| 168 | 62nd Street / Market Street | two_way_stop | 0 | 6 | 0 | 0 |
| 307 | 54th Street / Market Street | two_way_stop | 4 | 2 | 0 | 0 |
| 1408 | Avalon Avenue / Claremont Avenue | uncontrolled | 5 | 1 | 0 | 0 |
| 1439 | Alvarado Road / Tunnel Road | two_way_stop | 6 | 0 | 0 | 0 |

## Entry backlog by origin node at end of run (top 10)

| Node | Streets | Trips waiting | Offered veh/h (before scale) |
| --- | --- | --- | --- |
| 1756 | Claremont Avenue | 28 | 509 |
| 602 | Grove Shafter Freeway | 11 | 3551 |
| 858 | 66th Street / Telegraph Avenue | 2 | 40 |
| 1408 | Avalon Avenue / Claremont Avenue | 2 | 3 |
| 295 | 43rd Street / West Street | 1 | 313 |

## Flow on key streets (veh/h per direction, study-area links of 40 m or more)

| Street | Direction of travel | Links | Median flow | Max flow |
| --- | --- | --- | --- | --- |
| Telegraph | N | 12 | 750 | 774 |
| Telegraph | S | 10 | 808 | 858 |
| College | N | 3 | 203 | 203 |
| College | S | 3 | 280 | 280 |
| Claremont | N | 6 | 415 | 716 |
| Claremont | S | 7 | 425 | 776 |
| Alcatraz | E | 6 | 422 | 440 |
| Alcatraz | W | 6 | 354 | 424 |
| Hillegass | N | 4 | 73 | 89 |
| Hillegass | S | 4 | 56 | 73 |
| Colby | N | 7 | 85 | 91 |
| Colby | S | 7 | 121 | 158 |
| Martin | E | 2 | 125 | 125 |
| Martin | W | 2 | 110 | 110 |

## Largest demand origins (offered, before scale)

| Node | Streets | Veh/h |
| --- | --- | --- |
| 602 | Grove Shafter Freeway | 3551 |
| 265 | Ashby Avenue | 1240 |
| 943 | Telegraph Avenue / Ward Street | 937 |
| 1719 | Grove Shafter Freeway | 863 |
| 183 | San Pablo Avenue | 755 |
| 763 | Telegraph Avenue | 644 |
| 1672 | Warren Freeway | 580 |
| 1756 | Claremont Avenue | 509 |
| 275 | Market Street | 420 |
| 974 | Broadway | 331 |
