# traffic-simulation Specification

## Purpose
How the simulation models vehicles, intersections and route choice, and which results it reports.

## Requirements

### Requirement: Car-following
Vehicles SHALL accelerate according to the Intelligent Driver Model [Treiber2000] with collision-free ballistic integration [Treiber2015] at a fixed 0.25 s step, with per-driver parameters drawn from documented urban ranges.

#### Scenario: Approaching a stopped leader
- **WHEN** a vehicle approaches a stationary vehicle
- **THEN** it decelerates smoothly and stops with a positive gap, never overlapping

#### Scenario: Free road
- **WHEN** no leader is within range
- **THEN** the vehicle approaches its desired speed, bounded by the link speed limit times its compliance factor

### Requirement: Intersection control
The simulation SHALL model signals, all-way stops, two-way stops, uncontrolled intersections and traffic circles, using gap acceptance [Brilon1999, HCM7, Rodegerdts2010] wherever a movement must yield. A signal SHALL group its approaches into phases by street, so that the opposing approaches of one street share a phase and different streets never do, with at most six phases (ASSUMPTION: a cap; the signals of the Rockridge data need three, and approaches beyond the cap share a phase with the closest axis). A signal SHALL recompute its cycle (within 75 to 120 seconds) and green splits by Webster's method [Webster1958] every five minutes from the approach flows measured over the last window, with a minimum green, and a new plan SHALL start when the running cycle ends.

#### Scenario: Red signal
- **WHEN** a vehicle's approach is red
- **THEN** it stops at the stop line and proceeds after green

#### Scenario: Skewed multi-leg junction
- **WHEN** a signalized junction has five legs on three streets, two of them within 45 degrees of each other
- **THEN** each street has its own phase and approaches of one street share a phase

#### Scenario: Demand imbalance
- **WHEN** one street of a signalized crossing carries four times the flow of the other for several adaptation windows
- **THEN** its green is clearly longer than the other street's

#### Scenario: Stop sign
- **WHEN** a vehicle reaches a stop-controlled approach
- **THEN** it comes to a stop and enters only when conflicting traffic leaves an acceptable gap

#### Scenario: No gridlock from spillback
- **WHEN** the downstream link has no space
- **THEN** the vehicle does not enter the intersection

#### Scenario: Queue on a ramp
- **WHEN** vehicles queue on a motorway-class link whose next link is also motorway class
- **THEN** they wait and are not removed by the gridlock breaker, so the queue stays in the origin backlog

#### Scenario: Banned movement
- **WHEN** the network lists a turn ban for a link pair and the simulation runs in a period the ban applies to
- **THEN** cars never take that movement and route around it

#### Scenario: Lower-class approach without a sign
- **WHEN** a two-way stop node has stop signs on some approaches and an unflagged approach of a lower road class than the best approach
- **THEN** that approach yields like the flagged ones

### Requirement: Congestion-responsive route choice
Vehicles SHALL follow least-time routes using link travel times measured in the simulation, with a share of drivers re-routing periodically [Wardrop1952, Peeta2001].

#### Scenario: Arterial congestion
- **WHEN** an arterial's measured travel time rises above that of a parallel local street
- **THEN** some later drivers choose the local street

### Requirement: Deterministic and reproducible
Given the same network, demand, scenario and seed, the simulation SHALL produce identical results.

#### Scenario: Repeat run
- **WHEN** two runs use identical inputs and seed
- **THEN** their metrics after one simulated hour are identical

### Requirement: Cut-through metrics
The simulation SHALL report through-trip traffic on residential and service links inside the study area, per link and in aggregate. The aggregate headline SHALL be the number of through vehicles, in total and per hour, where a through vehicle is a trip with neither end at a node inside the study area (whatever the extent of the modeled region around it), counted once, the first time it exits a residential or service link inside the study area. The simulation SHALL also report the share of vehicle-distance on those links that is through traffic, and MAY report the through distance for calibration tools.

#### Scenario: Through trip on a local street
- **WHEN** a gate-to-gate trip traverses a residential link in the study area
- **THEN** that link's cut-through flow increases and the aggregate through-vehicle count increases by one

#### Scenario: Several local links
- **WHEN** a gate-to-gate trip exits three residential links
- **THEN** the aggregate through-vehicle count increases by one, not three

#### Scenario: Trips that do not count
- **WHEN** a trip starts or ends inside the study area, or a gate-to-gate trip stays on arterials
- **THEN** the aggregate through-vehicle count does not change

#### Scenario: Rate
- **WHEN** the elapsed simulated time is t seconds, at least one
- **THEN** the through vehicles per hour equal the count times 3600 divided by t

### Requirement: Safety surrogate metrics
The simulation SHALL report, for residential links in the study area, mean and 85th-percentile speed, the share of vehicle-time above 20 mph and 25 mph, and counts of car-following conflicts with time-to-collision below 1.5 s [Hayward1972, Mahmud2017], labeled as surrogates rather than crash predictions.

#### Scenario: Speeding on a local street
- **WHEN** vehicles travel a residential link above 25 mph
- **THEN** the share-above-25 metric rises

### Requirement: Network performance metrics
The simulation SHALL report completed trips, mean trip time and delay versus free flow, vehicles in network, and per-link flow, mean speed and density.

#### Scenario: Reading metrics
- **WHEN** the UI requests metrics
- **THEN** it receives a JSON document with these fields for the elapsed simulation window

### Requirement: Bicycles
The simulation SHALL model cyclists as agents with their own desired speeds that obey intersection control, use bike lanes where present, share the lane otherwise, and pass through modal filters. On a street with two or more lanes in the driver's direction, a driver in the curb lane SHALL pass a cyclist in the next lane only when that lane is clear beside the cyclist by the lane-change safety criterion [Kesting2007]. Otherwise the driver SHALL pass within its own lane when the lane leaves the least lateral room for passing (ASSUMPTION), and the pass SHALL count as a close pass when that room is under three feet [CVC21760]; where the lane is narrower the driver SHALL follow the cyclist.

#### Scenario: Shared street
- **WHEN** a car catches a cyclist on a two-way street with no bike lane and oncoming traffic
- **THEN** the car follows at the cyclist's speed until a gap in oncoming traffic lets it pass

#### Scenario: Modal filter
- **WHEN** a modal filter closes a street to cars
- **THEN** cyclists still travel through it

#### Scenario: Two lanes, the next lane clear beside the cyclist
- **WHEN** a car in the curb lane of a street with two lanes in its direction catches a cyclist and the other lane is empty
- **THEN** it passes in the other lane without slowing to the cyclist's speed, and the pass is not a close pass

#### Scenario: Two lanes, the next lane taken beside the cyclist
- **WHEN** a car in the curb lane catches a cyclist while another car rides in the other lane level with the cyclist
- **THEN** on 3.3 m lanes it passes within its lane and the pass counts as a close pass
- **AND** on 2.8 m lanes it follows at the cyclist's speed

### Requirement: Pedestrians and crossings
The simulation SHALL model pedestrians walking beside links and crossing at intersections and marked crossings, crossing with the parallel phase at signals and otherwise relying on driver yielding or gaps, with yielding rates cited from the literature. A pedestrian waiting at a crosswalk of an approach that must stop SHALL NOT wait for a vehicle on that approach that has neither completed its stop nor been released and can still stop at the line (ASSUMPTION: drivers obey the stop sign and pedestrians expect them to). A pedestrian SHALL NOT step off while a vehicle is on the crosswalk: from when the vehicle's front reaches it until its tail clears the far edge, a crosswalk depth beyond the point where the front reached it (ASSUMPTION: 3 m; the network does not place crosswalks along the street).

#### Scenario: Driver yields
- **WHEN** a pedestrian waits at an unsignalized marked crossing and an approaching driver yields
- **THEN** the vehicle stops before the crossing until the pedestrian has cleared it

#### Scenario: Signalized crossing
- **WHEN** a pedestrian reaches a signalized intersection
- **THEN** the pedestrian waits and crosses during the phase parallel to the crossing

#### Scenario: Car leaving over a waiting pedestrian's crosswalk
- **WHEN** a pedestrian waits at the crosswalk beyond an intersection and a car crosses the intersection and leaves over it
- **THEN** the pedestrian steps off only after the car's tail has cleared the crosswalk

#### Scenario: Car entering over a waiting pedestrian's crosswalk
- **WHEN** a pedestrian waits at the crosswalk before an intersection and a car that does not yield drives over it into the intersection
- **THEN** the pedestrian steps off once the car's tail has cleared the crosswalk, while the car is still crossing the intersection

#### Scenario: Car approaching an all-way stop
- **WHEN** a pedestrian waits at an all-way stop crosswalk where drivers do not yield, and a car approaches it at 11 m/s from 60 m with room to stop at the line
- **THEN** the pedestrian steps off while the car is still moving
- **AND** the car stops at the line and does not enter the intersection until the crosswalk is clear

### Requirement: Safety metrics for people walking and biking
The simulation SHALL report conflicts between cars and pedestrians or cyclists by post-encroachment time [Hayward1972, Mahmud2017] and close passes of cyclists as surrogate indicators. Each source-based injury severity score SHALL identify its injury endpoint, speed definition, population assumptions, and supported encounter geometry. Pedestrian and cyclist endpoints SHALL remain separate [Tefft2013, Lubbe2022]. A cyclist severity score using [Lubbe2022] SHALL use source-compatible relative kinematics; an encounter outside the source's supported geometry SHALL have an explicit unsupported severity status. The output SHALL include total and supported encounter counts and mean severity for each mode. An empty supported sample SHALL produce an unavailable mean with a reason. These conditional severity scores SHALL NOT be represented as crash probabilities or expected injuries.

The post-encroachment time of a car and a cyclist at a node SHALL be measured at the point where their paths cross [FHWA-SSAM2008, Mahmud2017]: from the first user's tail clearing that point to the second user reaching it, each timed along its own crossing as the junction model times it. Two movements onto the same exit SHALL be compared at the exit. The closing speed SHALL use each user's speed at that point. A vehicle's pass of a crosswalk SHALL be timed and scored when the vehicle reaches it and at its speed there: the crosswalk before an intersection as the vehicle enters the intersection, the crosswalk beyond it as the vehicle leaves. The pass SHALL end when the vehicle's tail clears the crosswalk. The post-encroachment time of a car and a pedestrian SHALL be measured at the point where the pedestrian's path crosses the center of the car's lane [Hayward1972, Mahmud2017]. The car occupies that point from its front reaching the crosswalk until its tail clears it, and the pedestrian passes it walking from the curb where it stepped off (ASSUMPTION: the lanes lie straight across the crossing, each as wide as the crossing allows per lane). Every pair of a car and a pedestrian SHALL be scored, and a waiting pedestrian SHALL NOT be given a start-up delay. A vehicle that stopped or slowed for a pedestrian SHALL count as exposure, never as a conflict, only at the crosswalk where it was held. The output SHALL carry a version of its meaning, and a stored result of another version SHALL NOT be read as current.

#### Scenario: Slower traffic past a crossing
- **WHEN** supported pedestrian encounters have identical exposure and geometry but lower impact-speed proxy values
- **THEN** their per-encounter score follows the declared [Tefft2013] curve and its disclosed interpolation rule
- **AND** the output continues to identify the value as a conditional severity surrogate

#### Scenario: Cyclist velocity changes
- **WHEN** two supported cyclist encounters have the same car velocity and different cyclist velocities
- **THEN** their source-compatible closing-speed inputs are calculated from both participants according to the documented [Lubbe2022] definition
- **AND** the scorer does not substitute car speed for closing speed

#### Scenario: Unsupported passing geometry
- **WHEN** an encounter's geometry is outside the adopted injury source's scope
- **THEN** the output records the encounter and its unsupported severity status
- **AND** it does not present a source-based injury score for that encounter

#### Scenario: No supported encounters
- **WHEN** a mode has no supported encounters during a run
- **THEN** its encounter count and support status are reported and its mean severity is unavailable
- **AND** the output does not report a measured zero severity

#### Scenario: Exposure changes without severity changes
- **WHEN** an encounter sample is duplicated without changing its individual scores
- **THEN** its count doubles and its mean stays unchanged
- **AND** both values remain available to reporting clients

#### Scenario: Second user enters before the first has left the node
- **WHEN** a car enters a node at 0 s, takes 4 s to cross, and its tail clears the point where a cyclist's path crosses its own at 2.0 s, and the cyclist enters at 2.5 s and reaches that point at 4.0 s
- **THEN** the encounter's post-encroachment time is 2.0 s and it is not a conflict

#### Scenario: Crosswalk beyond the intersection
- **WHEN** a pedestrian clears the crosswalk beyond an intersection 1.0 s before a car enters the intersection, crossing the car's lane last, and the car takes about 2 s to cross it
- **THEN** the car's pass of that crosswalk is timed when the car leaves the intersection, and it is an encounter but not a conflict

#### Scenario: Pedestrians after a car
- **WHEN** a car's tail clears a crosswalk and two pedestrians step off 0.25 s later at 2 m/s, one from the curb beside the car's lane and one from the far curb of a two-lane street
- **THEN** both are encounters and only the first is a conflict

#### Scenario: Car after a pedestrian
- **WHEN** a pedestrian walking at 1.3 m/s steps off from the curb beside a car's lane and the car's front reaches the crosswalk 4.25 s later, while the pedestrian is still on it
- **THEN** the encounter is timed from the pedestrian passing the center of the car's lane and is not a conflict

#### Scenario: Held at the near crosswalk
- **WHEN** a car stops for a pedestrian at the crosswalk before an intersection and then drives straight across, over a crosswalk beyond it that nobody has used
- **THEN** one pedestrian encounter is counted, as exposure at the crosswalk where the car was held

### Requirement: Per-mode performance metrics
The simulation SHALL report agents in the network, completed trips and mean trip time per mode and mean pedestrian crossing delay, while existing aggregate metrics continue to count cars only.

#### Scenario: Reading metrics
- **WHEN** the UI requests metrics
- **THEN** the document contains the per-mode and vulnerable-road-user sections

### Requirement: Run-averaged link statistics
The simulator SHALL be able to report, for each link, flow, cut-through flow and mean speed averaged over the simulated time since the start of the run (not including the settle interval), so a link's reported values change gradually as the run goes on.

#### Scenario: Quiet street
- **WHEN** a link has carried at least one vehicle since the start of the run
- **THEN** its reported flow stays above zero for the rest of the run and changes by at most the effect of the new evidence divided by elapsed time

### Requirement: Merges onto a multilane exit keep a time gap only
Two movements that merge onto the same multilane exit link SHALL be allowed to cross the node together once the first will have cleared the merge area by the time the second reaches it, while a merge onto a single-lane exit SHALL block until the vehicle has left the node.

#### Scenario: Two approaches, two exit lanes
- **WHEN** two saturated single-lane approaches merge at an uncontrolled node onto a two-lane exit
- **THEN** the exit passes at least 20% more vehicles than the same merge onto a single-lane exit

### Requirement: Right turn on red after a stop
A car whose next movement is a right turn and that has stood at the stop line of a signalized approach on red for the stop dwell SHALL be allowed to turn when no conflicting vehicle is in the node or within the critical gap of the minor-right turn, yielding to every conflicting movement. The rule is an ASSUMPTION (permitted at every signal; the legal text could not be read) and `Config::no_right_turn_on_red` turns it off.

#### Scenario: Light cross traffic
- **WHEN** a one-lane approach of right-turners faces 100 veh/h per lane of cross traffic
- **THEN** its discharge is above the no-turn-on-red discharge by the amount the red time and the two-way-stop right-turn follow-up headway allow (validation case b10)

### Requirement: A queue spilled back to an unsignalized merge counts as signal demand
The standing queue credited to a signalized approach in the adaptive plan SHALL include the standing vehicles of every link feeding an unsignalized merge that the queue has reached, up to the spill hop limit.

#### Scenario: Off-ramp merging ahead of a signal
- **WHEN** an off-ramp and a street merge into the approach of a signal and the approach queue reaches the merge
- **THEN** the ramp's standing vehicles count toward the approach's measured demand

### Requirement: Drivers keep their route unless an alternative is clearly better or the route is blocked
A car SHALL choose its route at departure from current measured link times and afterwards change it only when the route is blocked, or when it follows live guidance and an alternative is cheaper than the remaining route by more than the indifference band. Costs use current link times perceived with the driver's own perception error, drawn once for the trip (route choice on perceived costs). The guidance share (`Config::guided_share`, [Guin2021]) replaces any flat re-route share; the band and limits are ASSUMPTIONS in `params.rs`.

#### Scenario: Near-equal routes
- **WHEN** a driver following guidance faces an alternative cheaper by less than the band or the absolute floor
- **THEN** it keeps its route at every epoch

#### Scenario: Clearly better route
- **WHEN** an alternative without backtracking is cheaper by more than the band and the floor
- **THEN** the driver switches once and does not switch again within the minimum gap, and never more than the cap

#### Scenario: Backtracking
- **WHEN** the only cheaper alternative reverses onto the link just left or revisits a node of the trip and the current route is open
- **THEN** the driver keeps its route; if the route is closed the driver may backtrack

#### Scenario: Blocked route
- **WHEN** an intervention closes a link on the remaining route of a car, or its next link has had no room for the blocked-wait limit
- **THEN** the car re-plans, guided or not, and cars whose route is unaffected keep theirs

### Requirement: Wandering metrics of completed trips
When `Config::record_trips` is set the simulator SHALL record each completed car trip (links entered, en-route route changes, guidance flag) and report per trip the detour ratio against the shortest network distance and against the free-flow time-shortest route, repeated links and nodes, and reversals within 200 m.

#### Scenario: Toy network
- **WHEN** a trip follows the shortest route
- **THEN** its detour ratio is 1 and it has no loop or reversal; a trip that leaves along a link, returns by its reverse and takes another branch has a detour ratio above 1.3, a reversal and a repeated node

### Requirement: Runs start with agents already en route
Unless `Config::initial_load` is false (default true), the simulator SHALL place agents already en route at construction and at every reset. For each flow of the active period the number placed is Poisson with mean rate times the expected free-flow trip time (control delay included) times `INITIAL_CONGESTION`, an assumption. Each agent takes a position drawn uniformly by travel time along its own route, with the rest of its route intact. The result depends only on the seed and the inputs.

#### Scenario: Traffic at time zero
- **WHEN** a simulation is constructed or reset with initial loading on
- **THEN** its clock reads 0, it already holds agents on the network, and `initialAgents` and `initialSkipped` report how many were placed and how many found no room

#### Scenario: Count follows rate and trip time
- **WHEN** one flow runs over a route with a free-flow time T and rate r, over many seeds
- **THEN** the mean number placed is r x T x `INITIAL_CONGESTION` within Poisson noise

#### Scenario: Same seed, same state
- **WHEN** two simulations are built from the same inputs and seed, or one is reset
- **THEN** their initial states are identical

### Requirement: Placed agents are safe and respect the scenario
Agents SHALL be queued in lane order with a safe gap and a speed consistent with their leader, never beyond a stop line or inside a node. An agent with no room SHALL be shifted back or skipped and counted. The scenario's interventions SHALL be in force before placement, so no agent is placed on a link closed to it. An agent SHALL be placed in the lane a driver entering the link would choose: the lanes of a fork's band, a marked left-turn lane, an active pocket for a left-turner within the pocket's length of the stop line while the pocket holds fewer than its vehicles, and otherwise the side of the road of the turn it sorts for.

#### Scenario: Gaps, stop lines and closures
- **WHEN** agents are placed on a signalized network with a link closed by an intervention
- **THEN** consecutive vehicles in a lane are at least a vehicle length plus the standstill gap apart, none is beyond a stop line, and none is on the closed link, at construction and after a reset that carried the scenario

#### Scenario: Left-turners placed near a signal
- **WHEN** left-turners are placed on a two-lane approach to a signal with a pocket
- **THEN** some are placed in the pocket and the pocket never holds more than its three vehicles

### Requirement: Settle interval before time zero
After placing agents the simulator SHALL step a settle interval (`INITIAL_SETTLE_S`, an assumption) so signals hold queues and speeds are consistent, and the public clock SHALL then read 0.

#### Scenario: Clock after settling
- **WHEN** construction finishes
- **THEN** the clock reads 0 and the first step advances it to the step length

### Requirement: Results count from time zero and placed trips are partial
Metrics, link statistics, diagnostics, select-link records, wandering records, safety and vulnerable-user counters SHALL start at zero at time zero. A placed agent's trip began earlier, so its trip time, delay and detour are partial: it SHALL count in completed trips, flows, vehicle-miles, cut-through, speeds and conflicts but not in the mean trip time, mean trip delay, mean crossing delay or wandering statistics. A placed agent's time on the link it was placed on SHALL NOT enter the measured link and movement times that route costs use.

#### Scenario: Zero state
- **WHEN** a loaded simulation is read at time zero
- **THEN** spawned, completed trips, removals, vehicle-km, cut-through distance and link flows are all zero

#### Scenario: Partial trips stay out of the means
- **WHEN** placed agents finish their trips on a route whose free-flow time is T
- **THEN** they count as completed trips and the mean trip time stays at or above T, because only trips that began after the placement enter it

#### Scenario: Placed agents leave their first link
- **WHEN** a placed agent leaves the link it was placed on before any other vehicle has left that link
- **THEN** the link and its movements have no measured time

### Requirement: The router's control delays are measured in simulation and kept in one file
The control delay the router adds per movement at the end of a link (signal, all-way stop, minor approach at a two-way stop, traffic circle) SHALL be read from `crates/sim/data/node-delays.json` by the simulator and by the demand fit's static assignment. `tools/node-delays.ts` SHALL write that file from simulator runs: the flow-weighted median link delay of each control type less that of links that end at no control, with the table of groups beside the previous values.

#### Scenario: One place
- **WHEN** the file changes
- **THEN** the simulator's route costs and the assignment's route costs both use the new constants

### Requirement: Observed signal timing sets the cycle and the green of an approach
A signalized node MAY carry observed timings (periods, cycle, and the green of named incoming links). In a run of a listed period the plan SHALL use the observed cycle and green, and the other phases SHALL share the rest of the cycle by flow ratio with the usual minimum green; in other periods the Webster plan applies.

#### Scenario: Observed green
- **WHEN** a node has an observed cycle of 79 s and 4 s of green for one approach in the run's period
- **THEN** the plan has a 79 s cycle and a 4 s phase for that approach

#### Scenario: Reported against the observation
- **WHEN** a calibration report is written for a period with an observed timing
- **THEN** it shows the modeled cycle and green beside the observed values and the approach's discharge in vehicles per cycle

#### Scenario: Approach in two phases reported
- **WHEN** the observed approach of a lead-lag runs in a phase alone and in the opposing approach's phase
- **THEN** the report gives it the greens of both phases (57.2 s for 29.6 s alone and 27.6 s shared), not the first phase's alone

### Requirement: Unmarked crosswalks exist only at intersections
A node with two legs is a point along one street and SHALL NOT offer pedestrians a crossing unless it is marked [CVC275]. Nodes with three or more legs keep one crosswalk per leg, and a dead end keeps its way around the end.

#### Scenario: Way split on an arterial
- **WHEN** a pedestrian's walk needs the other side of a street at an unmarked node with two legs
- **THEN** the walk crosses at the next intersection or marked crossing instead

### Requirement: Yielding is bounded and ignores vehicles that cannot come
A driver SHALL NOT wait for a conflicting lane whose head stands at the stop line with no room to leave. After the courtesy wait (45 s, ASSUMPTION) a driver SHALL enter ahead of conflicting vehicles that move slower than queue speed, and a driver yielding to a waiting pedestrian SHALL move on. A conflicting stream at speed SHALL be given a real gap until the fallback wait (90 s, ASSUMPTION). Toward conflicting vehicles, a permissive left-turner at a signal SHALL get neither the courtesy wait nor the fallback: it turns after the opposing queue, in a gap or in the change interval. At an all-way stop these rules SHALL apply to the arrival order: a driver earlier in the order that stands at the line with no room to leave does not hold the others.

#### Scenario: Blocked major-street lane
- **WHEN** the head of a major-street lane stands at the line because its exit is full
- **THEN** a minor-street driver whose own exit has room crosses without waiting for it

#### Scenario: Heavy cross flow at speed
- **WHEN** a minor through movement or left turn faces 1,000 veh/h per direction on the major street
- **THEN** its capacity is within the range of the gap-acceptance formula [Brilon1999] (validation cases e6 and e9)

#### Scenario: Permissive left after a long wait at a signal
- **WHEN** a permissive left-turner at a signal has waited more than 45 s and the opposing queue is still moving off
- **THEN** it does not cut in ahead of the opposing queue

#### Scenario: All-way stop with a spillback-blocked driver first in order
- **WHEN** at an all-way stop the first driver in the arrival order stands at the line because its exit is full, and a crossing driver whose exit has room arrives 40 m back
- **THEN** the crossing driver enters within 20 s of arriving instead of waiting for the fallback

### Requirement: Pedestrians at a signal cross in the walk interval of the parallel phase
At a signal each crosswalk SHALL be served with the vehicular phase that runs parallel and adjacent to it, a phase of a neighboring leg that gives the crossed leg no green [FHWA-STM2008]. A pedestrian SHALL step off only in that phase's walk interval: enough green is left to clear the crossing at 1.22 m/s, or the green began less than 7 s ago [FHWA-STM2008].

#### Scenario: Arriving along the street to be crossed
- **WHEN** a pedestrian reaches a signal along the leg whose crosswalk they need
- **THEN** they wait for the cross street's phase and do not step off while the crossed approach has green

#### Scenario: Arriving late in the phase
- **WHEN** a pedestrian reaches the curb after the clearance interval of the parallel phase has begun
- **THEN** they wait for the next walk interval, and the crosswalk is clear when the crossed approach gets green

#### Scenario: No phase without green for the crossed leg
- **WHEN** every neighboring phase also serves the crossed leg
- **THEN** the pedestrian waits for a gap as at an unsignalized crossing

### Requirement: An observed approach can run in a phase of its own
When the observed timing of a signal marks an approach as having its own phase in the run's period, the plan SHALL take that approach out of the phase of its street and give it a phase right after it with the observed green, so that all its movements run while the opposing approach waits [FHWA-STM2008]. A protected left turn that leads or lags is represented this way, as an assumption.

#### Scenario: Split phases
- **WHEN** the eastbound and westbound approaches of a street are both marked with greens of 33.5 s and 27.5 s in a 110 s cycle
- **THEN** the plan has three phases, the two approaches never have green together, and the cross street takes the rest of the cycle

### Requirement: A crosswalk runs with the approach beside it
Where the two approaches that neighbor a crosswalk have different phases, the crosswalk SHALL be served with the phase of the approach that arrives on the next leg clockwise, the traffic that runs beside it [FHWA-STM2008], before the other is considered. A phase that gives green to an approach of the crossed leg SHALL NOT serve the crosswalk, including every phase of an approach that runs in two phases.

#### Scenario: Protected left turn
- **WHEN** an approach with a phase of its own turns left over a crosswalk
- **THEN** pedestrians use that crosswalk in the opposing approach's phase and the left turn meets no walk interval

#### Scenario: Leading approach beside the crosswalk's neighbor
- **WHEN** the crossed leg's approach leads alone and then runs in the phase of the approach on the next leg clockwise
- **THEN** the crosswalk is served in another neighboring phase, never in a phase in which the crossed approach has green

### Requirement: Marked left-turn lanes hold their link
A left-turn lane marked along a link [OSMTurnLanes] SHALL store left-turners along the whole link, and left-turners on that link SHALL use no other lane and wait upstream when it is full.

#### Scenario: Marked lane at a signal
- **WHEN** a quarter of the drivers on a four-lane approach with one marked left lane turn left
- **THEN** the three other lanes hold no left-turner

### Requirement: Drivers sort for a turn ahead of it and keep to that side
A driver entering a link SHALL sort for the first left or right turn at a link end that offers a choice within 150 m beyond the end of the link, passing over link ends with a single movement, and SHALL use only the lanes on that side of the road, the middle lane of an odd number included. Both rules are assumptions.

#### Scenario: Ramp joining a street before a signal
- **WHEN** a two-lane ramp joins a street 60 m before a signal where some of its drivers turn left
- **THEN** those drivers take the left lane of the ramp and the others may use both lanes

### Requirement: Local trips start and end along the block
A locally starting or ending car SHALL use the same physical curb location for the same request across scenarios. A legal baseline route SHALL identify its curb blocks when the demand provides only nodes. A gate or a block shorter than 20 m SHALL retain its junction endpoint, and so SHALL a block that a modal filter closes in both directions. Drivers SHALL obey the scenario's movement and access restrictions and the existing insertion gaps [Treiber2000].

#### Scenario: Filter at the origin junction
- **WHEN** an origin junction is filtered and a legal route still serves the requested curb
- **THEN** a local driver can enter from the curb without crossing the filtered junction

#### Scenario: Gate trips
- **WHEN** a trip starts at a gate
- **THEN** it enters at the start of its first link and its gate endpoint stays fixed across scenarios

#### Scenario: A filter changes the route
- **WHEN** the ordinary approach to a local address is closed
- **THEN** the car may reach that address on another legal approach and an inaccessible address yields an unserved request

#### Scenario: A filter on the address block
- **WHEN** a modal filter closes the block that holds a local address
- **THEN** trips to and from it use the block's end junctions and are not unserved

### Requirement: Route costs by turning movement
The simulator SHALL measure the time on a link separately for each movement at its end and SHALL add to a movement's cost the difference between the time of the vehicles that made that movement and the time of the link as a whole, so that the cost of a link and movement together is the larger of the free-flow time and the movement's measured time. Free-flow routing for metrics SHALL not use the measured times. When no vehicle made a movement in an update interval, its measured time SHALL be at least the time the oldest lane head waiting to make it has spent on the link.

#### Scenario: Left-turn queue beside free through lanes
- **WHEN** left-turners on a link wait 70 s and through vehicles 15 s
- **THEN** a route that goes straight on is charged about 15 s on that link and a route that turns left about 70 s

#### Scenario: Turn with a blocked exit beside a moving through lane
- **WHEN** a right-turner stands at the head of its lane for minutes while through vehicles keep leaving the link
- **THEN** the right turn's measured time does not fall below the time the right-turner has waited, as of the last update

### Requirement: A crossing vehicle does not reserve exit-lane room
A vehicle that begins to cross a node SHALL NOT add its length to the room that the next vehicle sees on the exit lane. A vehicle SHALL begin to cross only when the lane has room in front of its tail vehicle, with the leader's motion over `NODE_CROSS_S` credited, and a vehicle that finds no physical room on emerging SHALL stay in the node until there is.

#### Scenario: A left turn into a short single-lane link
- **WHEN** a saturated left-turn lane discharges during a protected green into a single-lane link of 32 m
- **THEN** vehicles begin to cross about every 2 to 3 s while the link is free, instead of every 3 to 4 s

### Requirement: A flow can make a given movement
A demand flow MAY carry `via`, a movement given as the ids of an entry link and an exit link, with an optional `maxDetour` (a ratio, default 1.3, ASSUMPTION) and an optional ordered list of `alternatives`, each an entry link and an exit link (ASSUMPTION: movements of the same turn family on parallel streets). A trip of such a flow SHALL be routed to the entry link, through the movement, and on to its destination, and every re-plan before the movement is made SHALL keep it, while the movement counts. A movement counts only when it is open, its route costs at most `maxDetour` times the plain route to the destination in the current network on free-flow costs (congestion alone does not drop a counted movement), and the route passes no node twice that the plain route does not also pass twice. The primary movement SHALL be taken when it counts, else the cheapest alternative that counts, else the trip SHALL take its plain route. The check SHALL run when the trip starts and at each re-plan before the movement is made. A demand file without `via` SHALL give the same results as before.

#### Scenario: Counted left turn
- **WHEN** a flow of 5 veh/h carries a via movement from the southbound approach of one street to a left turn onto the cross street
- **THEN** its trips take that left turn

#### Scenario: Closed exit
- **WHEN** an intervention closes the exit link of the movement
- **THEN** the trips of the flow take their plain routes unless an alternative counts

#### Scenario: Detour beyond the tolerance
- **WHEN** an intervention makes the route through the movement cost more than `maxDetour` times the plain route
- **THEN** the trips skip the movement and take an alternative that counts or their plain routes

#### Scenario: Blocked primary, open alternative
- **WHEN** the primary movement is banned and an alternative counts
- **THEN** every trip of the flow makes the alternative and none makes the primary

#### Scenario: Loop
- **WHEN** the route through the movement would pass a node twice that the plain route passes once
- **THEN** the movement does not count

### Requirement: An observed approach can have green alone and then with the opposing approach
When an observation lists the approach an approach also runs with, the plan SHALL give it a phase alone of its through green less the partner's green and add it to the partner's phase [FHWA-STM2008]. A link in two phases SHALL show the better signal state. The protected left of a lead-lag is shown this way as an assumption. A phase whose approaches all run on in the next phase SHALL end with no clearance interval, so the leading approach shows green without a break for its whole observed green and the cross street gets the rest of the cycle less the other phases' clearances. The observed lead green already holds the change interval of the leading left arrow, during which the through movement keeps green.

#### Scenario: Eastbound through 57.2 s, westbound 27.6 s
- **WHEN** an approach with 57.2 s of green runs with an opposing approach of 27.6 s in a 110 s cycle
- **THEN** the plan has three phases, the first with the approach alone for 29.6 s, the second with both for 27.6 s and the third with the cross street, and the approach has green for 57.2 s of the cycle

#### Scenario: No change interval inside the leading approach's green
- **WHEN** the same plan runs with 5 s of clearance after the shared phase and after the cross street
- **THEN** the second phase starts when the first one's green ends, the approach shows green for 57.2 s in one interval each cycle with no yellow or red inside it, and the cross street has 42.8 s

### Requirement: Through cars by intent
The simulator SHALL tally each through car once under the first demand intent that fits it, or under "other", at the moment the through count counts it, and SHALL report cars an hour per intent in `cutThrough.byIntent` (the demand's intents in order, then `other`; they sum to the through count). An intent fits a car by the freeway on-ramp on its planned route, by the off-ramp among the links it has driven, or, for an intent that names no ramp, by the intent its flow carries. It SHALL expose the cumulative number of those cars that left each link, per intent, and the cars per intent, origin and destination. Results SHALL be deterministic for a seed.

#### Scenario: Rows add up
- **WHEN** a run has through cars
- **THEN** the per-intent vehicles sum to `cutThrough.vehicles`

### Requirement: Simulator fingerprint
The simulator SHALL expose a fingerprint computed at build time from what can change a run: the `.rs` sources of its own module tree (names and contents, line endings normalized; the bins, the proposal search, the tests, the WASM glue and the validation and wandering tools excluded), the `data/*.json` files compiled into it, and the `Cargo.lock` entries of the dependencies it uses. The same inputs SHALL give the same value on any machine, and a change to any hashed input SHALL change it. The WASM build SHALL export it as `simulatorFingerprint()`.

#### Scenario: Same sources
- **WHEN** the simulator is built twice from the same sources on different machines
- **THEN** the fingerprint is identical

#### Scenario: Files that cannot change a run
- **WHEN** a file of the proposal search, a bin, a test, a hidden or non-JSON file in `data/`, or a lock entry of a WASM-only dependency changes
- **THEN** the fingerprint does not change

### Requirement: A debug dump lists the trails of trips that use given links
`calibrate` SHALL write, when `CAL_DUMP_PATH_TRIPS` names a file and `CAL_PATH_LINKS` lists link ids, one line per completed trip that used any of those links, with its identifier, origin, destination, whether the driver was guided and its whole trail. The dump SHALL not change the run.

#### Scenario: Trips on a street
- **WHEN** the links of one street are listed
- **THEN** the file has a line for each completed trip that drove any of them, with the links in driving order

### Requirement: Native and WASM builds give identical results
Every transcendental function the simulator uses (exponential, logarithm, power, sine, cosine, arctangent, hypotenuse) SHALL come from one deterministic implementation (`libm`), so the native and WASM builds compute the same bits for the same network, demand, scenario and seed.

#### Scenario: One PM hour
- **WHEN** the same PM hour is run natively and in the WASM build
- **THEN** the metrics, the vehicle positions, the link statistics and the per-intent link usage are identical, and `npm run check:wasm` compares them

#### Scenario: Optimizing the simulation step
- **WHEN** an optimization skips redundant work in the fixed-step loop and the network, demand, interventions, settings and seed match the reference run
- **THEN** both builds reproduce the reference run's vehicle positions, signal states, link statistics, trip intents and metrics at the same simulated times, including runs with a street intervention

### Requirement: Placed agents of a flow with an assumed movement make it
Initial placement SHALL route a car of a flow that carries an assumed movement as a trip of that flow would be routed from its origin. A placed car whose position is before the movement's exit link SHALL carry the movement as pending, and the expected number placed SHALL use that route.

#### Scenario: Car on the entry link
- **WHEN** agents are placed for a flow whose movement turns off an arterial at its first junction
- **THEN** every car placed on the entry link has the movement pending and turns off at its end, and no car past the movement has one

### Requirement: A re-plan around a blocked link keeps no movement it skips
A car that re-plans around a blocked next link SHALL drop its pending assumed movement when the new route does not make it. The new route SHALL NOT pass a junction the car has already driven through, and a car with no such way out keeps its route and waits.

#### Scenario: Skipped movement
- **WHEN** a car with a pending assumed movement leaves its blocked route by another link
- **THEN** its route no longer holds the movement and the car carries none

### Requirement: Per-intent link usage counts links left at or after time zero
The per-intent link usage of a through car SHALL credit only links it left at or after t = 0, so that on local links the sum over intents equals the through-car exit counter of the link.

#### Scenario: Placed and settled cars
- **WHEN** through cars were on the network at time zero
- **THEN** on every local link the per-intent usage summed over intents equals the through-car exit counter

### Requirement: Through cars are grouped by the freeway ramp they use
A demand MAY list freeway ramps (an id, a kind `on` or `off`, and the freeway-class links of the chain) and intents that match on `onRamp` or `offRamp`, a ramp id or `other` (any ramp of that kind no intent lists). The first intent in order that fits a car SHALL take it. A car that uses no ramp SHALL fall to the intents that name none. A demand without ramps SHALL tally as before.

#### Scenario: On-ramp from the planned route
- **WHEN** a through car is counted and its planned route ahead enters a listed on-ramp
- **THEN** it is tallied under the intent that names that on-ramp, and under the intent for other on-ramps when no listed intent names the ramp it will use

#### Scenario: Off-ramp from the links driven
- **WHEN** a through car that came off a listed off-ramp is counted
- **THEN** it is tallied under the intent that names that off-ramp

#### Scenario: First match wins
- **WHEN** an origin-and-destination intent is listed before the ramp intents
- **THEN** a car of a flow that carries it is tallied there, not under its ramp

### Requirement: The simulator reports how often a planned on-ramp is not the one driven
The simulator SHALL count, for counted through cars that planned an on-ramp and finished their trip, how many drove another ramp or none.

#### Scenario: Static costs
- **WHEN** route costs do not change a planned ramp
- **THEN** the count of cars that drove another ramp is zero

### Requirement: A flow can make two movements in order
A flow's movement MAY carry a second movement (`then`) with its own tolerance and alternatives. A trip SHALL make the first movement, then the second, each chosen and kept by the rules of an assumed movement; a stage that does not count SHALL fall back on its own (the first on its alternatives or the plain route, the second on its alternatives or the plain route from the first's exit). Placement SHALL carry the stage a car has still to make.

#### Scenario: Ramp, then turn
- **WHEN** a flow's first movement is an off-ramp and its second a turn at the ramp's terminal
- **THEN** every trip makes the ramp and then the turn, in that order

#### Scenario: Second movement banned
- **WHEN** the second movement is banned
- **THEN** the trips still make the first and take their plain route on

#### Scenario: Placed between the stages
- **WHEN** a car is placed after the first movement and before the second
- **THEN** it carries the second as its pending movement

### Requirement: Physical movements and routing costs
A stop-line detector SHALL count a vehicle passing that line. A marked left-turn lane SHALL retain its permitted movement under a change of control. Signal splits SHALL honor observed phase minima and the feasible generic minimum during adaptation. Every router SHALL charge the approach and its outgoing turn together and the final link once.

#### Scenario: Parking before the signal
- **WHEN** a trip finishes before the end of the approach link
- **THEN** it records link use without a stop-line passage

#### Scenario: No perceived cost dispersion
- **WHEN** forward and reverse routing minimize the same costs with no noise
- **THEN** they agree on the minimum cost even when movement adjustments are negative

### Requirement: Permissive left turns at a signal wait for the opposing queue
A left-turner at a signal with no green arrow SHALL turn only once the opposing queue has cleared, then in gaps of the opposing stream or as one of at most two sneakers in the change interval [Fambro1991] [FHWA-STM2008]. A conflicting car below its desired speed SHALL count as arriving after speeding up at its own acceleration, the critical gap SHALL be 4.5 s [Fambro1991], and the left-turner SHALL get neither the courtesy wait nor the yield fallback. The change interval of a sneaker SHALL be the clearance interval of the phase whose green its approach just lost, and the sneaker count SHALL reset only when the approach's green starts, so an approach that runs in two phases allows at most two sneakers a cycle. A vehicle that enters on yellow or red (a sneaker, or a car that cannot stop for the yellow) SHALL yield to every conflicting movement from an approach that has green, left turns included, with the critical gap of its own movement.

#### Scenario: Opposing queue at the start of green
- **WHEN** the opposing approach has a standing queue as its green starts
- **THEN** left-turners wait until it has cleared and turn in gaps or in the change interval, and validation cases p1 to p3 fall within the range of the [Fambro1991] method

#### Scenario: Observed clearance shorter than the default
- **WHEN** a phase ends with an observed 4 s clearance and a left-turner waits at the line 4 to 5 s after its green ended
- **THEN** it does not enter, because the cross street has green

#### Scenario: Red sneaker and a left turn on green
- **WHEN** a sneaker's left turn crosses or merges with the left turn of an approach that has green and a car on it is within the critical gap
- **THEN** the sneaker waits

#### Scenario: Lead-lag approach
- **WHEN** a left-turn queue waits on the leading approach of a lead-lag against a heavy opposing flow
- **THEN** at most two of its left-turners enter on yellow or red in any cycle

### Requirement: The earlier permissive-left rule stays available for comparison
`Config::queue_first_left` SHALL default to the queue-first rule. `Some(false)` (`calibrate --no-queue-first-left`) SHALL restore the rule used before this change, and the run manifest SHALL record which rule ran.

#### Scenario: Earlier rule for comparison
- **WHEN** a run sets `queue_first_left` to false
- **THEN** permissive left-turners take the courtesy wait and the yield fallback and estimate a starting opposing car's arrival as before this change

### Requirement: A trip waiting at a gate waits only behind trips for the same branch
Trips waiting at a gate SHALL enter in order per first link and, where the first link forks into straight-ahead branches with lanes of their own, per branch. A trip SHALL NOT pass another waiting trip with the same first link and branch. A gate SHALL examine at most 512 waiting trips per step (ASSUMPTION); a trip whose route is already planned and whose first link and branch are blocked in that step SHALL be passed over without counting toward that limit.

#### Scenario: One branch queued back to the gate
- **WHEN** one branch of a forking first link is queued back to the gate and the other is free
- **THEN** trips for the free branch enter at the rate they would with the other branch unqueued (validation case h4)

### Requirement: Pocketed permissive-left approaches are validated against the permitted-left method
Validation cases b3, b4, b9 and l1 SHALL take their expected per-lane capacity from the smaller of the permitted-left capacity over the left share and s x green share over the through share [Fambro1991] [FHWA-SIG2004], using the parameter band of cases p1 to p3.

#### Scenario: Assumptions are labeled
- **WHEN** the case notes or the report text for these cases are read
- **THEN** the 0.8 lower factor and the 3-vehicle class-rule pocket are labeled ASSUMPTION, and the notes say the band is wide and would also have passed the earlier left-turn rule

#### Scenario: One lane, 20% left turns, pocket
- **WHEN** case b4 runs
- **THEN** it reports the mean of seeds 1 to 10, compared with the band computed from the case's own mean green share, and its text says so

### Requirement: Circle entries yield by critical headway
At a traffic circle modeled as one node, a vehicle entering from an approach SHALL yield to each circulating vehicle whose path passes its entry for a window of t_c - t_f / 2 seconds that ends when that vehicle's tail has passed the entry, with t_f = 3.19 s and t_c = 5.19 s from the single-lane entry model of [Rodegerdts2007] in the Siegloch form. A circulating vehicle that will pass later than that window SHALL NOT block the entry.

#### Scenario: Entry against circulating traffic
- **WHEN** the validation suite feeds a saturated circle entry with 200, 600 and 1,000 veh/h circulating past it to a later exit
- **THEN** the entry flow lies within 0.8 to 1.2 times 1130 exp(-0.001 v_c) in each case (cases f1 to f3)

#### Scenario: Shared exit reported
- **WHEN** the circulating vehicles leave at the entering vehicles' exit instead
- **THEN** the case note reports that entry flow too, so the merge into one exit lane is visible apart from the entry rule

### Requirement: The historical junction policy keeps the old circle entry
Under the `historical` junction recovery policy a circle entry SHALL keep the earlier rule (blocked until every conflicting circulating vehicle in the node has passed).

#### Scenario: Sensitivity run on the old engine
- **WHEN** a run uses `junctionRecovery: historical`
- **THEN** circle entries behave as before round 29

### Requirement: Trip records and trip timings cover the same trips
When trips are recorded, the end of the initial-load settle interval SHALL clear both the trip records and the trip timings, so both lists hold the same completed trips in the same order.

#### Scenario: A trip completes during the settle interval
- **WHEN** a recorded run with initial loading completes a trip before time zero
- **THEN** neither `trip_records` nor `trip_timings` contains it, and the two lists have equal length with equal ids at each position

### Requirement: Route choice on perceived costs drawn once per driver
A car SHALL choose and re-plan its route as the shortest path on its own perceived costs. Each arc (a trip's first link, or a movement with the link it enters) SHALL be perceived as normal with mean its current cost and variance `ROUTE_DISPERSION_S` times that cost, truncated at zero [DaganzoSheffi1977], [Sheffi1985]. Each arc's deviate SHALL be fixed for the trip and derived from the driver's seed and the arc.

#### Scenario: Paired and native and WASM runs
- **WHEN** the same driver asks for a route in a native and a WASM run, or in a baseline and a scenario run on the same costs
- **THEN** it perceives every arc the same way

#### Scenario: Dispersion is an assumption
- **WHEN** no source gives a dispersion for urban street networks
- **THEN** `ROUTE_DISPERSION_S` is labeled ASSUMPTION and `Config::route_dispersion` can override it

#### Scenario: Equal routes with different numbers of junctions
- **WHEN** two routes of equal cost lead from an origin to a destination and one offers a side link onto the other at each of 20 junctions, each side link costing 2.5 standard deviations of the perceived difference more
- **THEN** between 45% and 55% of drivers stay on the route with the junctions (validation case r2)

#### Scenario: A costlier route
- **WHEN** two routes with no link in common differ in cost by d
- **THEN** the share on the costlier route is within 0.03 of Phi(-d / sqrt(dispersion x (cA + cB))) (validation cases r3 to r6)

#### Scenario: The same driver twice
- **WHEN** a driver with the same seed asks for a route twice on the same costs
- **THEN** it gets the same route

### Requirement: Lane changes along a link are safe
A car SHALL be able to move to an adjacent lane of the link it is on, and only when the new follower's acceleration after the change is at least -4 m/s^2 (MOBIL safety criterion [Kesting2007]) and the changer keeps at least `LC_MIN_GAP_M` (ASSUMPTION) to its new leader and follower. A driver SHALL wait 3 s (ASSUMPTION) between two changes. `Config::lane_changes` false keeps every car in the lane it entered by.

#### Scenario: Off
- **WHEN** `lane_changes` is false
- **THEN** every run is identical to the simulator without lane changes along a link

#### Scenario: Obstruction in one lane
- **WHEN** a standing vehicle blocks the left lane of a two-lane link that carries less than one lane's capacity
- **THEN** the flow past it is within 10% of the offered flow (validation case l2)

#### Scenario: Historical junction policy
- **WHEN** a run uses `junctionRecovery: historical`
- **THEN** no car changes lanes along a link

### Requirement: Discretionary lane changes follow the MOBIL incentive
A car SHALL make a lane change it does not need for its next movement only when its acceleration gain plus the politeness factor times the gains of its new and old followers exceeds 0.2 m/s^2 [Kesting2007], and only to a lane on the side of the road it sorts for. The politeness factor 0.2 (within the source's 0 to 0.5) and the check once a second are ASSUMPTIONS.

#### Scenario: Through driver behind a waiting left-turner
- **WHEN** a left-turner that did not fit in the pocket waits at the stop line in the inner lane and the outer lane has room
- **THEN** through drivers behind it move to the outer lane when the gap there is safe

### Requirement: Forced lane changes toward the next movement
A car whose lane cannot serve its next movement, or a left-turner at the entrance of a left-turn pocket with room, SHALL change toward a lane that serves it whenever the safety rule holds. ASSUMPTION: the source's bias for forced changes has no value, so the bias is taken larger than any acceleration difference. The head of a lane within the decision horizon of its node SHALL make these changes, and no other; a head that changes lanes SHALL take its node decision afresh in the new lane and SHALL leave the all-way-stop arrival order until it stops again.

#### Scenario: Left-turner reaches a pocket with room
- **WHEN** a left-turner in the inner lane reaches the pocket entrance and the pocket holds fewer than its three vehicles
- **THEN** it moves into the pocket if the safety rule allows

#### Scenario: Head of the inner lane reaches the pocket entrance
- **WHEN** a lone left-turner, the head of the inner lane of a two-lane approach to a signal, reaches the entrance of the empty pocket
- **THEN** it moves into the pocket before it turns

### Requirement: Closely spaced signals run one cycle
Two signals joined by at most `COORD_MAX_M` (120 m, ASSUMPTION) of road, a single link or links that go straight on through uncontrolled nodes, SHALL run one cycle, the longest of the group's own cycles [FHWA-STM2008] 6.3.1, 6.6.2. `Config::coord_max_m` 0 turns this off. A signal that runs an observed cycle and green for the run's period SHALL NOT join a group and SHALL keep its observed cycle and greens; an observation of the phasing alone does not keep a signal out. Coordination SHALL NOT change a cycle set by a `signal_timing` intervention: such a signal is a member only while its cycle is the group's longest, and is left out of the group otherwise ([FHWA-STM2008] 6.2.2, quoting the MUTCD: signals close together are coordinated unless they run different cycle lengths).

#### Scenario: Signals 200 m apart
- **WHEN** two signals are 200 m apart
- **THEN** each keeps its own cycle and offset

#### Scenario: Observed signal next to an unobserved one
- **WHEN** a signal with an observed 50 s cycle and greens of 29 s and 13 s is 90 m from a signal running a Webster cycle of 75 s or more
- **THEN** it keeps the 50 s cycle and the observed greens at start-up and after every adaptation

#### Scenario: Requested cycle shorter than the neighbor's
- **WHEN** a signal retimed to 60 s is 90 m from a signal running a Webster cycle of 75 s or more
- **THEN** it keeps 60 s at start-up and after every adaptation

#### Scenario: Equal requested cycles
- **WHEN** two signals 90 m apart are both retimed to 90 s
- **THEN** they run one cycle and the downstream green is offset by the travel time (validation cases c1 and c2)

### Requirement: Closely spaced signals are offset by travel time
In the direction with the larger approach flow, the downstream signal's green for the joining road SHALL start one free-flow travel time of that road after the upstream green of the approach that feeds it straight on [FHWA-STM2008] 6.6.4. At every adaptation the group's new plans SHALL take the common cycle and these offsets, each starting no earlier than the end of the signal's running cycle. A signal left out of every group keeps its own offset.

#### Scenario: SR-24 interchange on Telegraph Ave
- **WHEN** southbound carries more than northbound through the signals at Aileen St, 56th St and 55th St, 87 to 94 m apart
- **THEN** the southbound greens start in turn, each one travel time after the one upstream

### Requirement: An observed phase can come without timing
An observed signal timing MAY give the phasing alone: an approach in a phase of its own with no cycle and no green (both 0). The plan SHALL keep that phase structure and take its cycle and greens from the flows by Webster's method [Webster1958]. The area config SHALL accept such an observation only with `ownPhase` and with both `cycleSeconds` and `greenSeconds` left out.

#### Scenario: Protected left seen in the field
- **WHEN** a field observation says an approach has a left-turn arrow and no timing sheet exists
- **THEN** the approach runs in a phase of its own, its left turns meet no opposing flow, and the cycle stays within 75 to 120 s

### Requirement: Each phase of an observed plan keeps its own clearance
An observed timing MAY give a clearance interval per approach. The phase that holds an observed approach with its own clearance SHALL use it; the other phases SHALL use the timing's clearance, or `YELLOW + ALL_RED` when none is given. The plan SHALL hold the observed cycle exactly when the greens and these clearances add up to it, and SHALL be reported as an issue otherwise, never stretched. Each clearance SHALL lie between `YELLOW` and three times `YELLOW + ALL_RED`. A phase whose approaches all run on in the next phase (the lead of a lead-lag) SHALL have no clearance after it. The clearance a phase ends with is also the change interval its left-turners may use as sneakers.

#### Scenario: Split phases with a longer arterial clearance
- **WHEN** a 100 s plan gives two split phases of 17.0 s and 17.5 s with 4.5 s of clearance and an arterial phase of 50.5 s with 6.0 s
- **THEN** the plan runs a 100 s cycle with those greens, and each phase starts after the previous phase's green and its own clearance

#### Scenario: Clearances that do not fit
- **WHEN** the same plan gives the arterial phase 7.0 s of clearance
- **THEN** the plan is rejected with its budget (101.0 s) and its source

#### Scenario: Lead of a lead-lag
- **WHEN** a phase holds only approaches that also run in the next phase
- **THEN** the next phase starts when its green ends, and the budget counts no clearance for it

### Requirement: No pocket on an approach observed to have no left-turn lane
A link marked `noPocket` SHALL get no class-rule left-turn pocket, so its left-turners share the inner lane.

#### Scenario: Worksheet lane coding
- **WHEN** a signalized secondary approach is marked `noPocket`
- **THEN** it has only its tagged lanes and no pocket lane

### Requirement: Executed signal duration matches its declared plan
For every accepted signal plan, the sum of phase greens and applicable clearance intervals SHALL equal the declared executed cycle within numerical tolerance. The simulator SHALL validate this invariant on initialization and adaptation. Observed timings SHALL distinguish source durations from derived durations and retain source provenance [FHWA-STM2008]. The clearance interval that applies after the leading phase of a lead-lag is zero.

#### Scenario: Incompatible fixed observations
- **WHEN** an observed two-phase plan declares a 50-second cycle, fixed greens of 29 and 13 seconds, and five seconds of clearance after each phase
- **THEN** the plan is rejected with a diagnostic showing the 52-second required budget and its source, rather than executing it as a matching 50-second observation

#### Scenario: Observed timing fits
- **WHEN** observed greens, free-phase allocations, and clearances fit the declared cycle
- **THEN** the plan executes that cycle and preserves the accepted observed green durations

#### Scenario: Observation-specific clearance
- **WHEN** verified observation-specific clearance durations are supported and provided
- **THEN** allocation and validation use those durations consistently and retain their source rather than substituting global defaults

#### Scenario: An invalid plan reaches an output surface
- **WHEN** signal validation rejects a plan during setup or adaptation
- **THEN** the native and browser-facing callers receive its node, period, declared cycle, required budget, and observation source where available, and suppress results that would imply that plan was executed successfully

#### Scenario: Lead-lag budget
- **WHEN** a 110 s plan has a leading phase of 29.6 s, a shared phase of 27.6 s and a cross-street phase, with 5 s of clearance after the last two
- **THEN** the cross street gets 42.8 s and the greens and clearances add up to 110 s

### Requirement: A local trip has distinct physical endpoints
The simulator SHALL store distinct origin and destination positions for local trips and SHALL use the same positions for insertion, placement, completion and measurement. The sampling policy SHALL distinguish endpoint roles, remain deterministic for the seed and trip, and define how a legal directed route connects the positions. The policy SHALL be documented as an assumption unless supported by observations.

#### Scenario: One-link local trip
- **WHEN** a local trip is assigned distinct physical endpoints on one directed link
- **THEN** it drives the distance between them before completion and contributes that distance to the relevant exposure counters

#### Scenario: Exit behind the entry
- **WHEN** sampled endpoints cannot be served in their order on a directed link
- **THEN** the simulator follows its documented legal placement or routing policy and never completes the trip at its origin merely because the exit lies behind it

#### Scenario: Repeated and paired runs
- **WHEN** a run is reset or a paired scenario uses the same trip and available endpoint links
- **THEN** the physical endpoints are reproducible and remain the same requested locations

### Requirement: Trip delay uses the distance actually traversed
A trip's free-flow reference SHALL use the actual first and last link portions, the applicable driver compliance speed, and only the humps and node movements the trip traverses. The implementation SHALL expose enough information in tests or diagnostics to reconcile the reference with the trip path. Negative values caused by accounting errors SHALL NOT be hidden by clamping the result.

#### Scenario: Partial first and last links
- **WHEN** a local trip traverses only portions of its first and last links
- **THEN** the free-flow reference excludes the untraversed portions and agrees with the documented reference calculation within the integrator's stated numerical tolerance [Treiber2015]

#### Scenario: Hump outside the trip
- **WHEN** a hump lies before the trip's entry or beyond its exit on an endpoint link
- **THEN** that hump contributes no free-flow penalty to the trip

### Requirement: Trip event timestamps are causal
For every mode, the simulator SHALL preserve requested arrival time less than or equal to insertion time less than or equal to completion time. It SHALL use a documented convention for events within its fixed step and SHALL include waiting to enter in the trip-time definition when that definition starts at requested arrival.

#### Scenario: Arrival inside a simulation step
- **WHEN** a request arrives strictly between the start and end of a simulation step and can finish within that step
- **THEN** its completion time is no earlier than its arrival time and its measured duration is nonnegative

#### Scenario: Queue before insertion
- **WHEN** a trip waits for entry space
- **THEN** its requested arrival time is retained and its waiting time is counted once according to the documented trip-time definition

### Requirement: Terminal motion contributes to exposure
The simulator SHALL account for a vehicle's actual terminal distance and time before removing it from a link or completing its trip. Node transfers SHALL count each traveled portion once. The recorded terminal position SHALL be bounded by the physical exit position, with numerical tolerances documented for the ballistic integration [Treiber2015].

#### Scenario: Local completion within a step
- **WHEN** a vehicle reaches its local destination during a step
- **THEN** the distance and exposure from its previous position to the destination are recorded before completion, and no time after exit is charged

#### Scenario: Ordinary link exit
- **WHEN** a vehicle leaves a link for a node or gate
- **THEN** the final on-link increment and node increment are each counted once and their sum reconciles with the path driven

### Requirement: Recovery decisions are observable
The simulator SHALL count recovery decisions separately by reason, including courtesy behavior, approach-gap or stop-order fallback, attempts to bypass physical exclusion and any replacement recovery. It SHALL distinguish evaluated eligibility and blocked attempts from actual affected admissions. Actual admissions SHALL be counted once per transition. Diagnostics SHALL identify the node, movement and time and SHALL distinguish initialization from the measured run.

#### Scenario: Repeated blocked evaluations
- **WHEN** a waiting head repeatedly qualifies for a fallback but remains physically blocked
- **THEN** the reported actual-admission count remains unchanged and the diagnostics identify the blocked reason under a documented attempt-count definition

#### Scenario: Admission depends on courtesy
- **WHEN** a vehicle enters under a courtesy rule that changes the ordinary priority decision
- **THEN** one affected admission is attributed to that reason, node, movement and time

### Requirement: Production recovery preserves physical exclusion
Every production recovery policy SHALL preserve modeled conflict-point occupancy exclusion and downstream-space constraints regardless of a vehicle's waiting time. Behavioral courtesy MAY change priority under a documented assumption but SHALL NOT waive physical exclusion. Any reroute or removal used for recovery SHALL be reported and included in conservation accounting.

#### Scenario: Active conflict beyond the wait threshold
- **WHEN** `transit_blocks` reports an active physical conflict for a waiting vehicle whose wait exceeds a behavioral or recovery threshold
- **THEN** both permission and final admission remain blocked until physical occupancy permits passage

#### Scenario: Geometric conflict without temporal overlap
- **WHEN** two movements cross geometrically but their modeled conflict-point occupancy intervals do not overlap and other admission rules allow them
- **THEN** physical exclusion does not prohibit their valid concurrent movement

### Requirement: Invariants cover node transit
The simulator's invariant checker SHALL validate lane/transit membership, movement ownership, crossing progress and conflict-point occupancy intervals, including vehicle length and the model's clearance margin. A vehicle held by a blocked exit SHALL remain represented as occupying its actual position after its planned crossing time ends.

#### Scenario: Invalid membership
- **WHEN** an alive vehicle is simultaneously assigned to a lane and transit, or occurs in multiple transit records
- **THEN** the checker reports the vehicle and inconsistent memberships

#### Scenario: Delayed exit from a node
- **WHEN** an agent cannot leave a node after its planned transit time because its exit is blocked
- **THEN** the checker and admission policy use its actual remaining occupancy and do not assume it has disappeared

### Requirement: Vehicles held at a node exit stay physical
A vehicle that reaches the end of its node crossing behind a standing or crawling vehicle SHALL enter its exit lane as soon as there is physical room, at no more than the speed that lets it stop behind the lane's last vehicle. Without room it SHALL stand at the end of its path; its exit lane SHALL then offer no room to further admissions, and no other vehicle in the node SHALL advance onto a conflict point it still covers. The room margin and deceleration are assumptions.

#### Scenario: Standing queue on the exit
- **WHEN** a crossing vehicle finds a standing vehicle a few meters into its exit lane
- **THEN** it enters behind it at a speed from which it can stop, or stands at the end of its path while the lane is full, and no other vehicle crosses toward that lane while it stands

### Requirement: A vehicle behind a moving leader enters at its exit speed
A vehicle that reaches the end of its node crossing close behind a vehicle that is still moving SHALL wait until it could brake behind that vehicle from its exit speed and then enter at that speed. The speed that separates a moving from a crawling leader is an assumption.

#### Scenario: Moving leader just ahead
- **WHEN** a crossing vehicle reaches its exit lane close behind a vehicle that is still moving
- **THEN** it waits at the end of its path until it could brake behind that vehicle from its exit speed and then enters at that speed

### Requirement: Vehicles do not start toward one exit lane side by side
A vehicle SHALL NOT start crossing a node toward an exit lane while a vehicle from another approach lane that is crossing toward the same exit lane would still be within the room a new vehicle needs when this one emerges. Lane choice among several exit lanes SHALL count the vehicles already crossing toward each lane.

#### Scenario: Lane drop
- **WHEN** two lanes of one road continue as one lane at a node and both lanes are queued
- **THEN** their vehicles enter the single lane in turn, and the flow past the drop stays within the range of validation case i5

#### Scenario: Two exit lanes
- **WHEN** two vehicles leave two approach lanes at the same moment for a two-lane exit with equal room
- **THEN** they take different exit lanes

### Requirement: A vehicle held too long in a node is removed and reported
A vehicle held at the end of its node crossing for the gridlock removal time SHALL be removed, counted among gridlock removals and recovery removals, and logged with its node and movement. Movements between motorway links MAY wait instead, as motorway queues do on links. The removal time is an assumption.

#### Scenario: Exit stays full
- **WHEN** a vehicle has stood at the end of its crossing for the gridlock removal time on a non-motorway movement
- **THEN** it is removed, counted among gridlock removals and recovery removals, and logged with its node and movement

### Requirement: Adaptive signals measure demand from the overflow queue
When the green of a signalized approach ends, the simulator SHALL record its overflow queue: the vehicles then standing in its queue, spill-back over feeding links included up to the spill hop limit. A window SHALL measure `max(0, D + r1 - r0) + r1` vehicles, with `D` its stop-line crossings and `r0`, `r1` the last overflow queues recorded before it began and before it ended: arrivals by conservation plus the demand still waiting (record step M). Sampling at the end of green is an ASSUMPTION.

#### Scenario: Window ends at a different point of the cycle
- **WHEN** two runs differ only in where the 300 s adaptation window falls in a 75 s two-phase cycle, half a cycle apart, with 500 veh/h on one approach of each phase
- **THEN** the mean measured demand of each approach agrees between the runs within 5% and with its stop-line rate within 5%

#### Scenario: Queue that clears
- **WHEN** 30 vehicles cross the stop line while the overflow queue falls from 20 to 0
- **THEN** the window measures 10 vehicles, and never fewer than 0 when more clear than cross

#### Scenario: Queue that grows
- **WHEN** 30 vehicles cross while the overflow queue grows from 0 to 20
- **THEN** the window measures 70 vehicles: 50 arrivals and 20 still waiting

### Requirement: Trip diagnostics follow the driven trail
Detour, loop and free-flow figures of a trip SHALL be measured from the node where its first driven link starts, so a trip that begins mid-block is compared with the shortest route from where it drove.

#### Scenario: Stale origin
- **WHEN** a trip record names an origin node other than the start of its first link
- **THEN** its shortest length, free-flow length and node visits are those of the trail's own start
