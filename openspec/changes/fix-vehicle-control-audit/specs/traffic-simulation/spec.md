## MODIFIED Requirements

### Requirement: Forced lane changes toward the next movement
A car whose lane cannot serve its next movement, or a left-turner at the entrance of a left-turn pocket with room, SHALL change toward a lane that serves it whenever the safety rule holds. ASSUMPTION: the source's bias for forced changes has no value, so the bias is taken larger than any acceleration difference. The head of a lane within the decision horizon of its node SHALL make these changes, and no other; a head that changes lanes SHALL take its node decision afresh in the new lane and SHALL leave the all-way-stop arrival order until it stops again.

#### Scenario: Left-turner reaches a pocket with room
- **WHEN** a left-turner in the inner lane reaches the pocket entrance and the pocket holds fewer than its three vehicles
- **THEN** it moves into the pocket if the safety rule allows

#### Scenario: Head of the inner lane reaches the pocket entrance
- **WHEN** a lone left-turner, the head of the inner lane of a two-lane approach to a signal, reaches the entrance of the empty pocket
- **THEN** it moves into the pocket before it turns

### Requirement: Placed agents are safe and respect the scenario
Agents SHALL be queued in lane order with a safe gap and a speed consistent with their leader, never beyond a stop line or inside a node. An agent with no room SHALL be shifted back or skipped and counted. The scenario's interventions SHALL be in force before placement, so no agent is placed on a link closed to it. An agent SHALL be placed in the lane a driver entering the link would choose: the lanes of a fork's band, a marked left-turn lane, an active pocket for a left-turner within the pocket's length of the stop line while the pocket holds fewer than its vehicles, and otherwise the side of the road of the turn it sorts for.

#### Scenario: Gaps, stop lines and closures
- **WHEN** agents are placed on a signalized network with a link closed by an intervention
- **THEN** consecutive vehicles in a lane are at least a vehicle length plus the standstill gap apart, none is beyond a stop line, and none is on the closed link, at construction and after a reset that carried the scenario

#### Scenario: Left-turners placed near a signal
- **WHEN** left-turners are placed on a two-lane approach to a signal with a pocket
- **THEN** some are placed in the pocket and the pocket never holds more than its three vehicles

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

### Requirement: Route costs by turning movement
The simulator SHALL measure the time on a link separately for each movement at its end and SHALL add to a movement's cost the difference between the time of the vehicles that made that movement and the time of the link as a whole, so that the cost of a link and movement together is the larger of the free-flow time and the movement's measured time. Free-flow routing for metrics SHALL not use the measured times. When no vehicle made a movement in an update interval, its measured time SHALL be at least the time the oldest lane head waiting to make it has spent on the link.

#### Scenario: Left-turn queue beside free through lanes
- **WHEN** left-turners on a link wait 70 s and through vehicles 15 s
- **THEN** a route that goes straight on is charged about 15 s on that link and a route that turns left about 70 s

#### Scenario: Turn with a blocked exit beside a moving through lane
- **WHEN** a right-turner stands at the head of its lane for minutes while through vehicles keep leaving the link
- **THEN** the right turn's measured time does not fall below the time the right-turner has waited, as of the last update
