## MODIFIED Requirements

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

The post-encroachment time of a car and a cyclist at a node SHALL be measured at the point where their paths cross [FHWA-SSAM2008, Mahmud2017]: from the first user's tail clearing that point to the second user reaching it, each timed along its own crossing as the junction model times it. Two movements onto the same exit SHALL be compared at the exit. The closing speed SHALL use each user's speed at that point. A vehicle's pass of a crosswalk SHALL be timed and scored when the vehicle reaches it and at its speed there: the crosswalk before an intersection as the vehicle enters the intersection, the crosswalk beyond it as the vehicle leaves. The pass SHALL end when the vehicle's tail clears the crosswalk. The post-encroachment time of a car and a pedestrian SHALL be measured where the pedestrian's path crosses the car's lane [Hayward1972, Mahmud2017]: the car occupies that point from its front reaching the crosswalk until its tail clears it, and the pedestrian reaches it at the lane's center and leaves it at the lane's far edge, walking from the curb where it stepped off (ASSUMPTION: the lanes lie straight across the crossing, each as wide as the crossing allows per lane). Every pair of a car and a pedestrian SHALL be scored, and a waiting pedestrian SHALL NOT be given a start-up delay. A vehicle that stopped or slowed for a pedestrian SHALL count as exposure, never as a conflict, only at the crosswalk where it was held. The output SHALL carry a version of its meaning, and a stored result of another version SHALL NOT be read as current.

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
- **THEN** the encounter is timed from the pedestrian leaving the car's lane and is not a conflict

#### Scenario: Held at the near crosswalk
- **WHEN** a car stops for a pedestrian at the crosswalk before an intersection and then drives straight across, over a crosswalk beyond it that nobody has used
- **THEN** one pedestrian encounter is counted, as exposure at the crosswalk where the car was held
