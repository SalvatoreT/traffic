## MODIFIED Requirements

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

### Requirement: A crosswalk runs with the approach beside it
Where the two approaches that neighbor a crosswalk have different phases, the crosswalk SHALL be served with the phase of the approach that arrives on the next leg clockwise, the traffic that runs beside it [FHWA-STM2008], before the other is considered. A phase that gives green to an approach of the crossed leg SHALL NOT serve the crosswalk, including every phase of an approach that runs in two phases.

#### Scenario: Protected left turn
- **WHEN** an approach with a phase of its own turns left over a crosswalk
- **THEN** pedestrians use that crosswalk in the opposing approach's phase and the left turn meets no walk interval

#### Scenario: Leading approach beside the crosswalk's neighbor
- **WHEN** the crossed leg's approach leads alone and then runs in the phase of the approach on the next leg clockwise
- **THEN** the crosswalk is served in another neighboring phase, never in a phase in which the crossed approach has green

### Requirement: An observed approach can have green alone and then with the opposing approach
When an observation lists the approach an approach also runs with, the plan SHALL give it a phase alone of its through green less the partner's green and add it to the partner's phase [FHWA-STM2008]. A link in two phases SHALL show the better signal state. The protected left of a lead-lag is shown this way as an assumption. A phase whose approaches all run on in the next phase SHALL end with no clearance interval, so the leading approach shows green without a break for its whole observed green and the cross street gets the rest of the cycle less the other phases' clearances. The observed lead green already holds the change interval of the leading left arrow, during which the through movement keeps green.

#### Scenario: Eastbound through 57.2 s, westbound 27.6 s
- **WHEN** an approach with 57.2 s of green runs with an opposing approach of 27.6 s in a 110 s cycle
- **THEN** the plan has three phases, the first with the approach alone for 29.6 s, the second with both for 27.6 s and the third with the cross street, and the approach has green for 57.2 s of the cycle

#### Scenario: No change interval inside the leading approach's green
- **WHEN** the same plan runs with 5 s of clearance after the shared phase and after the cross street
- **THEN** the second phase starts when the first one's green ends, the approach shows green for 57.2 s in one interval each cycle with no yellow or red inside it, and the cross street has 42.8 s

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

## ADDED Requirements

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
