# Calibration report: rockridge pm_peak scale 1 seed 1 (60 min)

Offered demand 23563 veh/h x scale 1 = 23563 veh/h. Run took 22.9 s wall clock. Flow tables use the window after a 10 min warm-up; select-link and health figures cover the whole run from an empty network.

## Stability (design D4)

| Criterion | Threshold | Value | Result |
| --- | --- | --- | --- |
| Gridlock removals | 0 | 2 | FAIL |
| Backlog / spawned | < 2% | 1.5% (350 of 23270) | pass |
| Arterial mean speed (run) | > 4 m/s | 7.87 m/s (last 15 min 7.68) | pass |

Overall: **NOT STABLE**. Mean trip delay 202 s, mean trip time 466 s, completed 22905, unroutable 0.

| t (min) | vehicles in network | backlog | completed | removals | arterial speed in interval (m/s) |
| --- | --- | --- | --- | --- | --- |
| 5 | 2794 | 37 | 1944 | 0 | 8.30 |
| 10 | 2846 | 49 | 3778 | 0 | 8.08 |
| 15 | 2892 | 100 | 5670 | 1 | 7.97 |
| 20 | 2926 | 106 | 7568 | 1 | 7.92 |
| 25 | 2927 | 151 | 9507 | 1 | 8.21 |
| 30 | 3010 | 177 | 11397 | 2 | 8.02 |
| 35 | 3011 | 209 | 13331 | 2 | 7.72 |
| 40 | 3047 | 246 | 15283 | 2 | 7.57 |
| 45 | 3080 | 278 | 17174 | 2 | 7.72 |
| 50 | 3101 | 341 | 19054 | 2 | 7.60 |
| 55 | 3060 | 315 | 21026 | 2 | 7.93 |
| 60 | 3194 | 350 | 22905 | 2 | 7.51 |
## Wandering (completed car trips)

Detour ratio = distance driven (link and movement lengths) over the shortest network distance from the trip's origin to its destination. Detour against the free-flow route uses the time-shortest route with no congestion and no noise, which is what a purposeful driver without live information would follow (it differs from the shortest distance when a faster, longer road exists). A switch is a change of the remaining route while en route. Loops: the same link twice or the same node three or more times. Reversals: a link followed by its reverse within 200 m. 'Study-area vehicle-miles' are miles driven on links inside the study area; the last column is the share of them driven by trips with a detour ratio above 1.3. Guided drivers re-evaluate their route every epoch; the others keep their departure route unless it is blocked.

| Trips | n | Switches per trip | With a switch | Mean detour | Median detour | Detour > 1.3 | Detour > 2 | Mean detour vs free-flow route | Vs free-flow route > 1.3 | Loops | Reversals | Study veh-miles | Of them by detour > 1.3 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| all trips | 20903 | 0.04 | 3.6% | 1.103 | 1.064 | 6.8% | 0.2% | 1.041 | 3.3% | 0.0% | 0.5% | 2386 | 11.8% |
| gate to gate | 8474 | 0.06 | 6.1% | 1.101 | 1.076 | 5.1% | 0.0% | 1.038 | 2.6% | 0.0% | 0.3% | 807 | 16.1% |
| with a local end | 12429 | 0.02 | 1.9% | 1.104 | 1.056 | 8.0% | 0.3% | 1.042 | 3.8% | 0.0% | 0.6% | 1579 | 9.6% |
| guided drivers | 9468 | 0.08 | 7.7% | 1.104 | 1.065 | 7.0% | 0.2% | 1.042 | 3.3% | 0.0% | 0.4% | 1079 | 11.7% |
| other drivers | 11435 | 0.00 | 0.2% | 1.101 | 1.063 | 6.6% | 0.2% | 1.040 | 3.4% | 0.0% | 0.5% | 1307 | 11.9% |

## Reported patterns (diagnostics; configured in the targets file under `patterns`)

(a) Trips between the surface gates on the north side of the ramps and the freeway mainline gates, and the local-street (residential and service links in the study area) vehicle-miles they drive. Share = of all completed trips' local-street vehicle-miles (385 miles). No observed counterpart exists for this quantity (the targets file has only the select-link shares above).

| Trips | n trips | Local-street veh-miles | Share of all local-street veh-miles |
| --- | --- | --- | --- |
| surface gates to the freeway | 1672 | 38.8 | 10% |
| freeway to the surface gates | 1560 | 34.4 | 9% |

(b) Corridor trips: completed trips from beyond one end of the corridor's study-area extent (the bypass street and its arterial together) to beyond the other end, within a lateral limit of the corridor, by direction. 'Bypass' = at least N blocks (links) on the bypass street; 'arterial' = fewer bypass blocks and at least N on the arterial; 'other' = neither (another street, the freeway or a short use); blocks are counted on the corridor's study-area links. No observed counterpart exists for these shares. The related observed values are in the select-link table above: northbound Hillegass Ave traffic rarely ends on College Ave (6%), 21 to 33% jogs to Benvenue Ave, and southbound freeway-bound drivers on College Ave commonly arrive via Ashby Ave and Benvenue Ave and jog to Hillegass Ave.

| Bypass | Arterial | N | Direction | Corridor trips | Bypass | Arterial | Other | Mean bypass blocks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hillegass Avenue | College Avenue | 3 | N | 1449 | 4% | 8% | 88% | 0.2 |
| Hillegass Avenue | College Avenue | 3 | S | 1067 | 6% | 23% | 71% | 0.3 |

## Per-mode results

Offered: 23563 car veh/h; 626 bicycle flows (764/h); 2000 pedestrian flows (2907/h). Bicycle and pedestrian volumes are assumptions, not counts.

| Mode | In network | Completed | Mean time (s) | Other |
| --- | --- | --- | --- | --- |
| Car | 3194 | 22905 | 466 | |
| Bicycle | 54 | 771 | 273 | |
| Pedestrian | 357 | 2844 | 427 | mean crossing delay 8.5 s |

Pedestrian crosswalks at node 851: 117 completed in minutes 10.0 to 60.0, 140.4 per hour against 150.5 observed.

Vulnerable road users (surrogate indicators): pedestrian conflicts 503, bicycle conflicts 241, close passes 1122, pedestrian injury severity mean 0.078 (AIS4+, 8965 supported of 8965 encounters), cyclist injury severity mean 0.081 (MAIS3+F, 2012 supported of 5032 encounters) (separate endpoints, never summed), mean vehicle speed at pedestrian encounters 4.45 m/s.


## Volunteer whole-street counts

Each car counts once when it passes the last stop line after driving the full directed corridor in order. The measurement window is 50.0 minutes. The last two columns describe trips that visited any corridor link during the full run.

| Corridor | Counted whole street (veh/h) | Modeled whole street (veh/h) | Used in fit | Through trips on any link (veh/h) | Freeway trips on any link (veh/h) |
| --- | --- | --- | --- | --- | --- |
| Hillegass Avenue NB | 48 | 68 | yes | 118 | 98 |
| Colby Street NB | 102 | 76 | yes | 139 | 149 |
| Hillegass Avenue SB | 79 | 67 | yes | 105 | 105 |
| Colby Street SB | 39 | 44 | yes | 97 | 93 |

## Intent map: through cars by where they come from and where they are going

Through = neither trip end is in the study area. Groups are the approach groups of the area config (data/areas); a node that is not a gate takes the group of the nearest surface gate (ASSUMPTION). The arterial is the one a trip would use on the shortest free-flow path with the study area's residential and service streets closed, where that path runs on a boundary street near the study area.

Model figures are the mean of 1 seed(s), per hour of the run. Basis: OBSERVED = read from the resident volunteer count of Feb 25, 2025 or its headline shares; ASSUMPTION = inferred from those numbers or chosen.

### Colby Street NB

Observed: block volume 174 veh/h, whole-street cars 102, so through cars 102 to 145 veh/h. Model: 139 through cars per hour.

Observed (PM): 182 cars entered at the south end, 102 drove the whole street, 164 left it at Alcatraz Ave (131 left, 32 right, 1 straight), and 47% of the block's trips came from a freeway (the headline share). ASSUMPTION: freeway-origin cars that do not end along the street are 65 veh/h (the 82 freeway-origin trips on the block, 47% of 174, times the 182 / (182 + 47) of its cars that entered at the south end rather than joining on the way), spread over the 164 exits in proportion (0.40); the other through cars come from the Telegraph Ave and south-side approaches that feed the street's south end. Ranges: low = 131 (32) x 0.47 x 0.62 (the whole-street share of exits), high = 131 (32) x 0.47.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | OBSERVED turn count x ASSUMPTION share (131 left turns x 0.40) | 52 (38 to 62) | 61 | within |
| Telegraph Ave and south-side traffic using Colby St to reach Alcatraz Ave west, Telegraph Ave north and Ashby Ave | ASSUMPTION: the through left-turners (131 x 0.62 = 81) that are not off-ramp traffic | 29 (19 to 43) | 42 | within |
| SR-24 off-ramp traffic using Colby St to reach College Ave and Berkeley (right at Alcatraz Ave) | OBSERVED turn count x ASSUMPTION share (32 right turns x 0.40) | 13 (9 to 15) | 12 | within |
| Telegraph Ave and south-side traffic using Colby St to reach College Ave and Berkeley | ASSUMPTION: the through right-turners (32 x 0.62 = 20) that are not off-ramp traffic | 7 (5 to 11) | 16 | above |
| Intents listed, together | | 101 (71 to 131) | 131 | |
| Other through cars (no intent listed) | | | 8 | |

Model through cars by origin and destination group (largest 12 of 21 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 61.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 20.0 | Claremont Avenue then College Avenue |
| Telegraph Ave to the south (downtown Oakland) | Telegraph Ave from the north (Berkeley) | 10.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 9.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 6.0 | SR-24 then Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 4.0 | none near the study area |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 4.0 | Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | Telegraph Avenue |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 4.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | Alcatraz Ave from the west (Emeryville side) | 2.0 | College Avenue then Alcatraz Avenue |
| San Pablo Ave (Emeryville and West Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 2.0 | Alcatraz Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 2.0 | Claremont Avenue |
| other pairs | | 11.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 91 veh/h; Claremont Avenue then College Avenue 20 veh/h; Claremont Avenue 9 veh/h; SR-24 then Claremont Avenue then College Avenue 6 veh/h; none near the study area 4 veh/h; Alcatraz Avenue 2 veh/h.

### Hillegass Avenue NB

Observed: block volume 110 veh/h, whole-street cars 48, so through cars 48 to 95 veh/h. Model: 118 through cars per hour.

Observed (PM): 94 cars entered at the south end, 48 drove the whole street, 109 left it at Alcatraz Ave (43 west, 54 east, 12 straight), and 47% of the block's trips came from a freeway. ASSUMPTION: freeway-origin through cars are 40 veh/h (52 freeway-origin trips times 94 / (94 + 29)), spread over the exits in proportion (0.37); the through share of exits is 48 / 109 = 0.44.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| SR-24 off-ramp traffic using Hillegass Ave to reach Alcatraz Ave west and Telegraph Ave north | OBSERVED turn count x ASSUMPTION share (43 left turns x 0.37) | 16 (9 to 20) | 28 | above |
| SR-24 off-ramp traffic using Hillegass Ave to reach College Ave and Berkeley | OBSERVED turn count x ASSUMPTION share (54 right turns x 0.37) | 20 (11 to 25) | 36 | above |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach Alcatraz Ave west | ASSUMPTION: through exits (43 x 0.44) that are not off-ramp traffic | 3 (0 to 10) | 13 | above |
| Telegraph Ave and south-side traffic using Hillegass Ave to reach College Ave and Berkeley | ASSUMPTION: through exits (54 x 0.44) that are not off-ramp traffic | 4 (0 to 13) | 24 | above |
| Intents listed, together | | 43 (20 to 68) | 101 | |
| Other through cars (no intent listed) | | | 17 | |

Model through cars by origin and destination group (largest 12 of 23 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 24.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 20.0 | SR-24 |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 17.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | Alcatraz Ave from the west (Emeryville side) | 11.0 | College Avenue then Alcatraz Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | College Ave from the north (Berkeley) | 9.0 | SR-24 then Claremont Avenue then College Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 7.0 | Telegraph Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 7.0 | SR-24 then Claremont Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Ashby Ave from the west (Emeryville and I-80) | 3.0 | College Avenue then Alcatraz Avenue |
| Telegraph Ave to the south (downtown Oakland) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 3.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | Shattuck Ave from the north (Berkeley) | 2.0 | College Avenue |
| San Pablo Ave (Emeryville and West Oakland) | Claremont Ave and Tunnel Rd toward the hills | 2.0 | Alcatraz Avenue then Claremont Avenue |
| SR-24 westbound off-ramps (arriving from the Caldecott Tunnel) | Shattuck Ave from the north (Berkeley) | 2.0 | SR-24 then Telegraph Avenue then Alcatraz Avenue |
| other pairs | | 11.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 52 veh/h; SR-24 21 veh/h; College Avenue then Alcatraz Avenue 15 veh/h; SR-24 then Claremont Avenue then College Avenue 9 veh/h; SR-24 then Claremont Avenue 7 veh/h; Alcatraz Avenue then Claremont Avenue 2 veh/h.

### Hillegass Avenue SB

Observed: block volume 160 veh/h, whole-street cars 79, so through cars 79 to 120 veh/h. Model: 105 through cars per hour.

Observed (PM): 178 cars entered at the top (76 turned in from Alcatraz Ave west, 98 from the east, 4 came straight from the north), 79 drove the whole street, and 68% of the block's trips (109 veh/h) went to a freeway. ASSUMPTION: freeway-bound cars that did not join mid-street are 87 veh/h (109 x 178 / (178 + 44)), half of the 174 turn-ins; low = the whole-street share of the turn-ins (0.45), high = the freeway-bound share without the mid-street correction (0.63).

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Telegraph Ave, Alcatraz Ave west and West Berkeley traffic turning off Alcatraz Ave onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (76 turn-ins x 0.50) | 38 (34 to 48) | 30 | below |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Hillegass Ave to reach SR-24 | OBSERVED turn count x ASSUMPTION share (98 turn-ins x 0.50) | 49 (44 to 62) | 50 | within |
| Intents listed, together | | 87 (78 to 110) | 80 | |
| Other through cars (no intent listed) | | | 25 | |

Model through cars by origin and destination group (largest 12 of 14 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 30.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 27.0 | College Avenue then Claremont Avenue then SR-24 |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 16.0 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 15.0 | Claremont Avenue then SR-24 |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 7.0 | College Avenue then Claremont Avenue then SR-24 |
| Ashby Ave from the west (Emeryville and I-80) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 2.0 | none near the study area |
| Alcatraz Ave from the west (Emeryville side) | Claremont Ave and Tunnel Rd toward the hills | 1.0 | Alcatraz Avenue then Claremont Avenue |
| Ashby Ave from the west (Emeryville and I-80) | Claremont Ave and Tunnel Rd toward the hills | 1.0 | none near the study area |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Claremont Ave and Tunnel Rd toward the hills | 1.0 | none near the study area |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) | 1.0 | none near the study area |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | Telegraph Ave to the south (downtown Oakland) | 1.0 | Telegraph Avenue |
| College Ave from the north (Berkeley) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 1.0 | College Avenue |
| other pairs | | 2.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 47 veh/h; College Avenue then Claremont Avenue then SR-24 34 veh/h; Claremont Avenue then SR-24 16 veh/h; none near the study area 6 veh/h; Alcatraz Avenue then Claremont Avenue 1 veh/h; College Avenue 1 veh/h.

### Colby Street SB

Observed: block volume 160 veh/h, whole-street cars 39, so through cars 39 to 117 veh/h. Model: 97 through cars per hour.

Observed (PM): 139 cars entered at the top (76 from Alcatraz Ave west, 50 from the east, 13 from the north), 39 drove the whole street, 45% of the block's trips (72 veh/h) went to a freeway and 22% came by way of Telegraph Ave. ASSUMPTION: freeway-bound cars that did not join mid-street are 46 veh/h (72 x 139 / (139 + 79)), 0.365 of the 126 turn-ins; low = the whole-street share (0.31), high = the unadjusted freeway share (0.57). The Telegraph Ave cars are the 22% x 160 = 35 of the 76 west turn-ins.

| Intent | Basis | Implied veh/h | Model veh/h | Position |
| --- | --- | --- | --- | --- |
| Southbound Telegraph Ave traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (35 Telegraph Ave cars x 0.365) | 13 (11 to 20) | 19 | within |
| Alcatraz Ave west, Ashby Ave and West Berkeley traffic using Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (41 other west turn-ins x 0.365) | 15 (13 to 23) | 19 | within |
| College Ave and Berkeley traffic turning off Alcatraz Ave (from the east) onto Colby St to reach SR-24 | OBSERVED turn count x ASSUMPTION share (50 east turn-ins x 0.365) | 18 (15 to 29) | 28 | within |
| Intents listed, together | | 46 (39 to 72) | 66 | |
| Other through cars (no intent listed) | | | 31 | |

Model through cars by origin and destination group (largest 12 of 23 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 17.0 | College Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 14.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 11.0 | Telegraph Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 9.0 | Claremont Avenue then SR-24 |
| Shattuck Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 9.0 | none near the study area |
| College Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 7.0 | College Avenue then Claremont Avenue then SR-24 |
| Telegraph Ave from the north (Berkeley) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 5.0 | none near the study area |
| Ashby Ave from the west (Emeryville and I-80) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 3.0 | SR-24 |
| San Pablo Ave (Emeryville and West Oakland) | Claremont Ave and Tunnel Rd toward the hills | 3.0 | Alcatraz Avenue then Claremont Avenue |
| Emeryville and West Oakland streets (55th to 67th Streets) | Claremont Ave and Tunnel Rd toward the hills | 3.0 | none near the study area |
| Alcatraz Ave from the west (Emeryville side) | SR-13 Warren Freeway (via SR-24 east) | 2.0 | SR-24 |
| Alcatraz Ave from the west (Emeryville side) | SR-24 eastbound on-ramps (toward the Caldecott Tunnel) | 2.0 | SR-24 |
| other pairs | | 12.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 25 veh/h; none near the study area 21 veh/h; College Avenue 17 veh/h; Claremont Avenue then SR-24 10 veh/h; SR-24 9 veh/h; College Avenue then Claremont Avenue then SR-24 7 veh/h.

### Study area, all residential and service streets

Model: 664 through cars per hour.

Model through cars by origin and destination group (largest 12 of 68 pairs):

| From | To | Model veh/h | Arterial otherwise used (free flow, local streets closed) |
| --- | --- | --- | --- |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Telegraph Ave from the north (Berkeley) | 77.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | SR-24 westbound on-ramps (toward Oakland and I-980) | 68.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 52.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Telegraph Ave from the north (Berkeley) | 50.0 | Claremont Avenue then College Avenue |
| Telegraph Ave from the north (Berkeley) | SR-24 westbound on-ramps (toward Oakland and I-980) | 41.0 | Telegraph Avenue |
| Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | 35.0 | Telegraph Avenue |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Alcatraz Ave from the west (Emeryville side) | 23.0 | Claremont Avenue |
| Claremont Ave and Tunnel Rd toward the hills | SR-24 westbound on-ramps (toward Oakland and I-980) | 22.0 | Claremont Avenue then SR-24 |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Claremont Ave and Tunnel Rd toward the hills | 21.0 | SR-24 |
| South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) | Shattuck Ave from the north (Berkeley) | 18.0 | Claremont Avenue |
| SR-24 eastbound off-ramps (arriving from Oakland and I-980) | Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) | 18.0 | Telegraph Avenue |
| Emeryville and West Oakland streets (55th to 67th Streets) | Claremont Ave and Tunnel Rd toward the hills | 18.0 | Alcatraz Avenue then Claremont Avenue |
| other pairs | | 221.0 | |

By the arterial these cars would otherwise use: Telegraph Avenue 330 veh/h; Claremont Avenue 63 veh/h; Claremont Avenue then College Avenue 58 veh/h; none near the study area 58 veh/h; Alcatraz Avenue then Claremont Avenue 31 veh/h; SR-24 31 veh/h.

By origin group: South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 156; SR-24 eastbound off-ramps (arriving from Oakland and I-980) 130; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 112; Telegraph Ave from the north (Berkeley) 51; Telegraph Ave to the south (downtown Oakland) 44; College Ave from the north (Berkeley) 31; Emeryville and West Oakland streets (55th to 67th Streets) 24; Claremont Ave and Tunnel Rd toward the hills 22; West Oakland to the southwest (Adeline St, Market St) 22; San Pablo Ave (Emeryville and West Oakland) 16.

By destination group: SR-24 westbound on-ramps (toward Oakland and I-980) 184; Telegraph Ave from the north (Berkeley) 140; Berkeley side streets north of Alcatraz Ave (Dana, Regent, Hillegass, Benvenue) 97; South-east Oakland (Broadway, Pleasant Valley Ave, Piedmont) 62; Claremont Ave and Tunnel Rd toward the hills 58; Alcatraz Ave from the west (Emeryville side) 39; Shattuck Ave from the north (Berkeley) 22; College Ave from the north (Berkeley) 17; SR-24 eastbound on-ramps (toward the Caldecott Tunnel) 11; Berkeley hills to the northeast (Evergreen Ln, Gravatt Dr) 9.


## Through cars by intent (cut-through intent view)

A through car is tallied once, under the first intent that fits it (the on-ramp on its planned route, the off-ramp it has driven, or the origin and destination groups of its trip), at the moment the through count counts it. Cars an hour over the run, the same window as the through-car figure (667 an hour).

| Intent | Basis | Cars an hour | Share |
| --- | --- | --- | --- |
| on-2853241697 | observed | 183 | 27% |
| Other on-ramps | assumed | 15 | 2% |
| off-52990846 | observed | 131 | 20% |
| Other off-ramps | assumed | 6 | 1% |
| Downtown, south and west Oakland traffic using side streets to reach Berkeley and Telegraph Ave north | assumed | 155 | 23% |
| Berkeley and Telegraph Ave north traffic using side streets to reach downtown, south and west Oakland | assumed | 48 | 7% |
| Oakland cross-town traffic (West Oakland, Broadway, Piedmont, Emeryville) using side streets near Claremont Ave and Telegraph Ave | assumed | 62 | 9% |
| Other (no intent listed) |  | 67 | 10% |

Intents listed cover 90% of through cars.


## Select-link shares: modeled vs observed (design D5: headline = freeway shares, tolerance +/-10 pp)

- Hillegass Avenue NB: 4 links (path Claremont Avenue -> Alcatraz Avenue (434 m)), 203 trips (184 completed)
- Colby Street NB: 8 links (path Claremont Avenue -> Alcatraz Avenue (680 m)), 280 trips (265 completed)
- Hillegass Avenue SB: 4 links (path Alcatraz Avenue -> Claremont Avenue (433 m)), 181 trips (162 completed)
- Colby Street SB: 8 links (path Alcatraz Avenue -> Claremont Avenue (680 m)), 200 trips (185 completed)

| Block | Side | Via | Observed | Modeled | Diff (pp) | n trips | Headline |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hillegass Avenue NB | from | freeway | 47% | 48% | +1 | 203 | within |
| Hillegass Avenue NB | to | Benvenue Avenue | 21% (PM 33%) | 1% | -32 | 203 |  |
| Hillegass Avenue NB | to | College Avenue | 6% | 13% | +7 | 203 |  |
| Hillegass Avenue NB | to | Alcatraz Avenue WB | 27% | 40% | +13 | 203 |  |
| Colby Street NB | from | freeway | 47% | 53% | +6 | 280 | within |
| Colby Street NB | to | Alcatraz Avenue WB | 48% | 49% | +1 | 280 |  |
| Colby Street NB | to | Telegraph Avenue | 25% | 38% | +13 | 280 |  |
| Colby Street NB | to | College Avenue | 3% | 4% | +1 | 280 |  |
| Hillegass Avenue SB | from | Alcatraz Avenue WB | 46% | 43% | -3 | 181 |  |
| Hillegass Avenue SB | from | Benvenue Avenue | 26% | 13% | -13 | 181 |  |
| Hillegass Avenue SB | from | College Avenue | 16% | 23% | +7 | 181 |  |
| Hillegass Avenue SB | to | freeway | 57% (PM 68%) | 58% | -10 | 181 | within |
| Colby Street SB | from | Alcatraz Avenue EB | 43% | 25% | -18 | 200 |  |
| Colby Street SB | from | Alcatraz Avenue WB | 46% | 25% | -21 | 200 |  |
| Colby Street SB | from | Telegraph Avenue | 22% | 24% | +2 | 200 |  |
| Colby Street SB | to | freeway | 45% | 46% | +2 | 200 | within |
| Colby Street SB | to | Forest Street | 34% | 14% | -20 | 200 |  |

Headline shares within tolerance: 4 of 4. Observed column uses the PM-peak share where one is given and the period is pm_peak. 'Via' shares are the fraction of select-link trips using that street before (from) or after (to) the block; freeway = origin / destination gate with a motorway-class link attached.

## Claremont ramps: streets used before the on-ramp / after the off-ramp

Observed shares are for traffic from/to the north only. 'Modeled' is over all trips on the ramps and any visit to the street (an upper bound for streets that serve both sides). 'Modeled, side' counts only trips whose surface end lies on the side of the ramp stated in the targets file (`freewayRamp.side`), and for a street with a qualifier ("north of X") only its links on that side of X.

| Direction | Via | Observed | Modeled | n ramp trips | Modeled, side | n side trips |
| --- | --- | --- | --- | --- | --- | --- |
| onto freeway | College Avenue | 16% | 22% | 784 | 25% | 653 |
| onto freeway | Hillegass Avenue | 12% | 13% | 784 | 16% | 653 |
| onto freeway | Martin Street | 10% | 12% | 784 | 13% | 653 |
| onto freeway | Colby Street | 8% | 11% | 784 | 13% | 653 |
| onto freeway | Telegraph Avenue north of Alcatraz Avenue | 8% | 19% | 784 | 13% | 653 |
| onto freeway | Benvenue Avenue | 5% | 5% | 784 | 6% | 653 |
| from freeway | College Avenue | 10% | 10% | 672 | 10% | 639 |
| from freeway | Martin Street | 10% | 12% | 672 | 13% | 639 |
| from freeway | Colby Street | 8% | 14% | 672 | 15% | 639 |
| from freeway | Hillegass Avenue | 5% | 11% | 672 | 11% | 639 |
| from freeway | Benvenue Avenue | 3% | 3% | 672 | 3% | 639 |

## Top 15 links by delay

| Link | Street | Class | Lanes | Len (m) | End node control | Delay (veh-h) | Stopped (veh-h) | Mean stopped veh | Flow (veh/h) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4175 | (unnamed) | Motorway | 2 | 142 | uncontrolled | 25.51 | 4.85 | 4.9 | 1522 |
| 4167 | (unnamed) | Motorway | 3 | 75 | uncontrolled | 11.98 | 3.73 | 3.7 | 2581 |
| 4382 | Warren Freeway | Motorway | 2 | 744 | uncontrolled | 11.30 | 4.10 | 4.1 | 1058 |
| 2921 | Russell Street | Residential | 1 | 260 | uncontrolled | 10.94 | 8.83 | 8.8 | 169 |
| 3395 | Ashby Avenue | Primary | 1 | 129 | signal | 10.78 | 8.86 | 8.9 | 469 |
| 460 | Sacramento Street | Tertiary | 2 | 104 | two_way_stop | 10.17 | 8.59 | 8.6 | 398 |
| 4397 | Ashby Avenue | Primary | 2 | 96 | signal | 9.60 | 7.80 | 7.8 | 469 |
| 4329 | Claremont Avenue | Secondary | 2 | 113 | signal | 9.24 | 7.79 | 7.8 | 541 |
| 834 | Martin Luther King Junior Way | Secondary | 4 | 49 | signal | 8.99 | 6.27 | 6.3 | 1642 |
| 2982 | Woolsey Street | Residential | 1 | 254 | two_way_stop | 7.80 | 5.62 | 5.6 | 209 |
| 1049 | Adeline Street | Secondary | 4 | 43 | signal | 7.33 | 6.21 | 6.2 | 1193 |
| 755 | Market Street | Tertiary | 2 | 77 | signal | 7.29 | 6.27 | 6.3 | 595 |
| 1051 | Adeline Street | Secondary | 4 | 50 | signal | 7.09 | 6.07 | 6.1 | 870 |
| 1651 | (unnamed) | Motorway | 2 | 121 | uncontrolled | 6.90 | 1.08 | 1.1 | 1684 |
| 3434 | Claremont Avenue | Secondary | 1 | 93 | all_way_stop | 6.78 | 3.92 | 3.9 | 454 |

## Top 15 nodes by blocked time

Blocked time = lane-head seconds waiting at the stop line without permission (signal red, conflict, stop sign or no downstream space).

| Node | Streets | Control | Gate | Blocked (lane-h) | of which no downstream space | Signal plan at end (cycle: greens) |
| --- | --- | --- | --- | --- | --- | --- |
| 680 | 52nd Street / Shattuck Avenue | signal |  | 5.23 | 0.14 | 110 s: 30/28/43 |
| 1406 | Ashby Avenue / Claremont Avenue | signal |  | 5.15 | 0.26 | 75 s: 29/16/15 |
| 447 | Adeline Street / Alcatraz Avenue | signal |  | 5.05 | 0.10 | 75 s: 27/38 |
| 446 | Market Street / Stanford Avenue | signal |  | 4.29 | 0.24 | 75 s: 25/40 |
| 331 | 52nd Street / Martin Luther King Junior Way | signal |  | 4.07 | 0.02 | 75 s: 32/33 |
| 30 | 57th Street / Adeline Street / Market Street | signal |  | 4.01 | 0.05 | 75 s: 19/26/15 |
| 713 | 51st Street / Telegraph Avenue | signal |  | 3.43 | 0.02 | 75 s: 43/22 |
| 332 | 55th Street / Martin Luther King Junior Way | signal |  | 3.40 | 0.06 | 75 s: 32/33 |
| 1080 | 62nd Street / Claremont Avenue / College Avenue | signal |  | 3.38 | 0.04 | 75 s: 20/25/15 |
| 851 | Alcatraz Avenue / Telegraph Avenue | signal |  | 3.13 | 0.06 | 75 s: 43/22 |
| 37 | San Pablo Avenue / Stanford Avenue | signal |  | 3.07 | 0.01 | 75 s: 30/35 |
| 479 | Adeline Street / Martin Luther King Junior Way / Stanford Avenue | signal |  | 3.03 | 0.04 | 75 s: 50/15 |
| 185 | Alcatraz Avenue / Sacramento Street | signal |  | 2.94 | 0.04 | 75 s: 40/25 |
| 947 | Ashby Avenue / Telegraph Avenue | signal |  | 2.86 | 0.00 | 75 s: 30/35 |
| 1220 | Ashby Avenue / College Avenue | signal |  | 2.73 | 0.07 | 75 s: 43/22 |

Phases of the five most blocked signals (green s: approach links with their lanes, link ids in brackets):

- node 680: 30 s: 52nd Street 4L [1662]; 28 s: 52nd Street 4L [1666], 52nd Street 4L [1662]; 43 s: Shattuck Avenue 2L [1653], Shattuck Avenue 2L [1705]
- node 1406: 29 s: Ashby Avenue 1L [3395], Ashby Avenue 2L [3426]; 16 s: Claremont Avenue 2L [4329]; 15 s: Claremont Avenue 3L [3447]
- node 447: 27 s: Adeline Street 4L [1049], Adeline Street 4L [1051]; 38 s: Alcatraz Avenue 2L [1048], Alcatraz Avenue 2L [1133]
- node 446: 25 s: Stanford Avenue 3L [941], Stanford Avenue 3L [1055]; 40 s: Market Street 4L [1108], Market Street 3L [1111]
- node 331: 32 s: Martin Luther King Junior Way 4L [704], Martin Luther King Junior Way 4L [761]; 33 s: 52nd Street 2L [758], 52nd Street 1L [760]

## Gridlock removals by link (top 10)

| Link | Street | End node | Control | Removals | First at (min) |
| --- | --- | --- | --- | --- | --- |
| 1646 | Claremont Avenue | 52nd Street / Claremont Avenue / Telegraph Avenue | signal | 1 | 13.8 |
| 853 | 55th Street | 55th Street / Market Street | signal | 1 | 27.7 |

## Cars cleared from gridlock near and far (judged zone)

Judged zone: the study area, its bounding streets and the junctions on them, plus nodes within 200 m of it along the network (111 nodes, 329 links). A far clearing counts against the stability rule when its blocking chain (vehicles held at least 60 s by a full exit, at the 5 s snapshot before it) reaches a link in the zone.

| Buffer (m) | Near | Far | Far, chain reaches the zone | Judged |
| --- | --- | --- | --- | --- |
| 100.0 | 0 | 2 | 0 | 0 |
| 200.0 | 0 | 2 | 0 | 0 |
| 400.0 | 1 | 1 | 0 | 1 |

| Far node | Streets | Distance from the study area (m) | Cleared | Chain reaches the zone |
| --- | --- | --- | --- | --- |
| 341 | 55th Street / Market Street | 1154.0 | 1 | 0 |
| 613 | 52nd Street / Claremont Avenue / Telegraph Avenue | 326.0 | 1 | 0 |

Entry backlog at the end of the run: 2 trips waiting at origins in the zone, of 350 in all.

| Bounding street | Links | Longest standing queue on one link (m) | Link (length m) | At (min) | Share of samples with a link full |
| --- | --- | --- | --- | --- | --- |
| Telegraph Avenue | 28 | 78.0 | 1604 (94.0) | 34.4 | 0.015 |
| Alcatraz Avenue | 14 | 85.0 | 4238 (84.0) | 21.0 | 0.012 |
| College Avenue | 6 | 104.0 | 2805 (102.0) | 30.4 | 0.067 |
| Claremont Avenue | 13 | 59.0 | 2751 (171.0) | 48.0 | 0.0 |
| CA 24 | 3 | 39.0 | 1945 (188.0) | 34.0 | 0.0 |

## Junction recovery

Policy `physical`. Node entries by cars and cyclists in the run: 758653 (settle interval 0). An admission is an entry the ordinary rule would have refused; head-seconds count the time a waiting head vehicle had the reason invoked, and the part of it in which it still could not enter. Courtesy and the yield fallback change priority only; under `physical` the conflict bypass never admits.

| Reason | Admissions per hour | Per 1,000 entries | Head-s invoked | Head-s blocked |
| --- | --- | --- | --- | --- |
| courtesy | 216.0 | 0.285 | 1182 | 1118 |
| yield fallback | 121.0 | 0.159 | 35 | 0 |
| conflict bypass | 0.0 | 0.000 | 48 | 48 |

Vehicles removed while held in a node by a full exit: 0 (0.0 per hour, included in the gridlock removals).

| Node | Streets | Control | Courtesy | Yield fallback | Conflict bypass | Held removals |
| --- | --- | --- | --- | --- | --- | --- |
| 165 | Alcatraz Avenue / Baker Street | two_way_stop | 4 | 11 | 0 | 0 |
| 727 | 52nd Street | uncontrolled | 12 | 3 | 0 | 0 |
| 1429 | Claremont Avenue / Claremont Boulevard | two_way_stop | 15 | 0 | 0 | 0 |
| 492 | Aileen Street / Shattuck Avenue | two_way_stop | 5 | 9 | 0 | 0 |
| 342 | 56th Street / Shattuck Avenue | two_way_stop | 6 | 6 | 0 | 0 |
| 1405 | Claremont Boulevard / Russell Street | two_way_stop | 9 | 2 | 0 | 0 |
| 141 | 63rd Street / Lowell Street / Market Street | two_way_stop | 6 | 3 | 0 | 0 |
| 404 | Arlington Avenue / Market Street | two_way_stop | 4 | 5 | 0 | 0 |
| 1216 | College Avenue / Woolsey Street | two_way_stop | 7 | 2 | 0 | 0 |
| 171 | Acton Street / Ashby Avenue | two_way_stop | 5 | 3 | 0 | 0 |

## Entry backlog by origin node at end of run (top 10)

| Node | Streets | Trips waiting | Offered veh/h (before scale) |
| --- | --- | --- | --- |
| 602 | Grove Shafter Freeway | 332 | 4090 |
| 1756 | Claremont Avenue | 9 | 499 |
| 442 | 63rd Street / Martin Luther King Junior Way | 2 | 38 |
| 1216 | College Avenue / Woolsey Street | 2 | 43 |
| 824 | 57th Street / Telegraph Avenue | 1 | 8 |
| 1089 | 63rd Street / College Avenue | 1 | 111 |
| 1230 | Avalon Avenue / Claremont Boulevard | 1 | 8 |
| 1405 | Claremont Boulevard / Russell Street | 1 | 29 |
| 1717 | Tunnel Road | 1 | 88 |

## Flow on key streets (veh/h per direction, study-area links of 40 m or more)

| Street | Direction of travel | Links | Median flow | Max flow |
| --- | --- | --- | --- | --- |
| Telegraph | N | 12 | 1076 | 1103 |
| Telegraph | S | 10 | 958 | 991 |
| College | N | 3 | 319 | 320 |
| College | S | 3 | 580 | 582 |
| Claremont | N | 6 | 497 | 797 |
| Claremont | S | 7 | 529 | 900 |
| Alcatraz | E | 6 | 548 | 563 |
| Alcatraz | W | 6 | 337 | 398 |
| Hillegass | N | 4 | 134 | 136 |
| Hillegass | S | 4 | 127 | 142 |
| Colby | N | 7 | 133 | 174 |
| Colby | S | 7 | 115 | 162 |
| Martin | E | 2 | 110 | 110 |
| Martin | W | 2 | 136 | 136 |

## Largest demand origins (offered, before scale)

| Node | Streets | Veh/h |
| --- | --- | --- |
| 602 | Grove Shafter Freeway | 4090 |
| 265 | Ashby Avenue | 1156 |
| 1672 | Warren Freeway | 1086 |
| 943 | Telegraph Avenue / Ward Street | 1048 |
| 183 | San Pablo Avenue | 835 |
| 763 | Telegraph Avenue | 793 |
| 974 | Broadway | 601 |
| 1756 | Claremont Avenue | 499 |
| 324 | 51st Street / Martin Luther King Junior Way | 470 |
| 275 | Market Street | 410 |
