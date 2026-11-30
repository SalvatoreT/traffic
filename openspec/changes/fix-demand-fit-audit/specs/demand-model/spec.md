## ADDED Requirements

### Requirement: The static assignment classifies turns from leg bearings
The static assignment SHALL classify each movement (through, left, right, U-turn) and measure each traffic-circle arc from the leg bearings the simulator uses (`Network::leg_bearing`: the importer's `fromBearing` and `toBearing`, else the chord to the point 25 m along the geometry), not from the geometry next to the node. The corner length of a movement SHALL keep the local geometry, as in the simulator.

#### Scenario: Staggered junction drawn along the through street
- **WHEN** a side street's link runs along the through street for its first 30 m and its leg bearing points west from a northbound approach
- **THEN** the movement onto it is a left turn and carries the left-turn penalty

#### Scenario: U-turn by bearing
- **WHEN** the geometry of a movement reads as a left turn but the bearings differ by more than 2.6 rad and the node has another exit
- **THEN** the movement is not in the graph, as in the simulator

### Requirement: Local trip ends keep their address blocks in the static assignment
For a car flow that is not gate to gate, the static assignment SHALL pin the first and last links of the flow's noiseless free-flow route, at each local end whose block has at least `MID_BLOCK_MIN_M` between its stop and emerge positions (the simulator's `assign_curbs` rule, an ASSUMPTION there). Every perceived draw SHALL start on the pinned first link and end on the pinned last link; a draw that cannot SHALL take the unpinned route.

#### Scenario: Two near-equal first blocks
- **WHEN** a local origin has two first links of 100 m and about 101 m to a gate, and the dispersion is above zero
- **THEN** every draw starts on the first link of the noiseless route

#### Scenario: Gate to gate
- **WHEN** both ends of a flow are gates
- **THEN** no link is pinned and the draws choose their first link

### Requirement: Ramp movements come from each route
The ramp choice SHALL take each part's share and feeder from the routes that make the movement: per loaded route, the first off-ramp link and the link before it on that route. A later ramp link on the same route SHALL count as that ramp's continuation. The builder SHALL write one part per (feeder, ramp) movement.

#### Scenario: One ramp reached through two feeders
- **WHEN** one draw reaches a ramp from link 0 and another from link 3
- **THEN** the flow gets two parts, with vias (0, ramp) and (3, ramp), each half of the volume

### Requirement: The guard cut stops at the lower bound
The capacity guard's cut of flows that touch no count SHALL NOT take a flow below its lower bound. Where the counted flows alone exceed a link's limit, the count SHALL win and the uncounted flows SHALL stay at their lower bound.

#### Scenario: Counted flow above the limit
- **WHEN** a counted flow of 120 veh/h and an uncounted flow of 10 veh/h share a link limited to 100 veh/h
- **THEN** the uncounted flow keeps at least its lower-bound factor

### Requirement: Gate-prior ceilings skip near-zero totals
A gate or node direction whose static-fit total is below 0.05 veh/h (ASSUMPTION: a numerical floor) SHALL get no gate-prior ceiling.

#### Scenario: Total of 1e-9 veh/h
- **WHEN** a gate's static total leaving is 1e-9 veh/h
- **THEN** no ceiling station is made for it

### Requirement: A station is held by the net pull on its flows
The fit SHALL count a station outside tolerance as held when the step its flows take, with every term on them and after the bounds, moves its assigned volume toward the target by at most 1% of its log error times its volume (ASSUMPTION). A held station SHALL stay in the update and leave the stopping test.

#### Scenario: Station against a share constraint
- **WHEN** a count station and a share constraint hold the same flow in opposite directions
- **THEN** the fit stops on tolerance before its iteration limit

### Requirement: The conflict list names share constraints and outweighing stations
The conflict list SHALL name as opposing a share constraint that pulls a shared flow the other way (by the flow's numerator fraction), a station outside tolerance the other way, and a station within tolerance the other way that has the higher weight.

#### Scenario: Station held by a share constraint
- **WHEN** a count station ends outside tolerance because a share constraint pulls its flow the other way
- **THEN** its conflict entry lists the share constraint as opposing

### Requirement: Simulated membership takes the offered trips from the runs
The membership file SHALL carry, in each pool (`stations`, `blocks` and the through pool), a table `simulated`: for every car pair of the runs' demand, its volume in veh/h summed over the runs, whether or not the pair hit a station. The hit lists and `trips` SHALL keep only pairs with a hit. The measured share of a pair SHALL take its offered trips from `simulated`, less the runs times the pinned flows' volume of the pair. A file without `simulated` SHALL keep the earlier rule.

#### Scenario: Pair without a recorded trip count
- **WHEN** a pair is absent from `trips`, its build volume is 10 veh/h, `simulated` gives 30 veh/h over 30 runs and it has 5 hits
- **THEN** the share's denominator is 30 trips plus the prior, not 300

#### Scenario: Older file
- **WHEN** the file has no `simulated` table
- **THEN** a pair absent from `trips` takes the build's volume times the runs, as before

### Requirement: An equal split of a shared ramp row is an assumption
When several ramps share one published ramp row, the builder SHALL divide the row equally and SHALL label each share `ASSUMPTION(split)` in the ramp volume and the station basis. Such a ramp SHALL keep its count station and its part in the ramp K estimate, at the same value as before.

#### Scenario: Two ramps on one row
- **WHEN** two on-ramps match a row of 900 ADT
- **THEN** each takes 450 ADT labeled `ASSUMPTION(split)`, and a ramp alone on its row stays `DATA`

## MODIFIED Requirements

### Requirement: The loop stops early only on seed noise
From the second pass on, the loop SHALL compare the pooled membership after pass k with the pool after pass k - 1 (equal-weight means of the passes, the 1/n average). Per station, the shift of the pooled seed-mean flow and, per pair at the station, the shift of the pooled seed-mean pair flow are (pass k - pool of passes 0 to k - 1) / (k + 1), with standard error sqrt(se_k^2 + se_pool^2) / (k + 1), where se_pool = sqrt(sum of the passes' se^2) / k. The loop SHALL form, for flow and for membership (the sum over pairs of the absolute shift, against the sum of their standard errors), the root mean square over stations of the shift divided by the root mean square of its standard error. It SHALL stop early only when both ratios are at most 1.25 (ASSUMPTION, user decision 2026-11-30) in every view and period. Pass k SHALL run fresh seeds: the base seeds shifted by k times their span (1 to 10 on pass 0, 11 to 20 on pass 1).

#### Scenario: Nothing moved
- **WHEN** pass k lies within its standard error of the pool of the earlier passes in every view and period
- **THEN** the loop builds the final demand from the pool of the passes run so far

#### Scenario: A station moved by many standard errors
- **WHEN** one station's flow on pass k differs from the pool of the earlier passes by many combined standard errors
- **THEN** the loop runs the next pass

#### Scenario: Fresh seeds
- **WHEN** the loop runs with seeds 1 to 10
- **THEN** pass 1 runs seeds 11 to 20 and pass 2 runs seeds 21 to 30
