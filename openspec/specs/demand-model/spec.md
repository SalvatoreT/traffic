# demand-model Specification

## Purpose
How baseline travel demand for a study area is built from public data and what the simulator can rely on in a demand file.

## Requirements

### Requirement: Origin–destination flows
Baseline demand SHALL be expressed as origin–destination vehicle flows per time period following the Demand contract (version 1), including at least a weekday PM peak and a midday period.

#### Scenario: Loading demand
- **WHEN** the simulator loads the Rockridge demand file
- **THEN** every flow references existing nodes and has a non-negative rate

### Requirement: Derived from public data with provenance
Demand SHALL be synthesized from public sources (traffic counts, census commute flows) and the demand file SHALL list each source with URL and a note of how it was used; values that are assumptions rather than data SHALL be labeled as such.

#### Scenario: Count available for a street
- **WHEN** a public traffic count exists for a gate street
- **THEN** the gate's peak inflow is scaled from that count and the provenance entry names the dataset

#### Scenario: No count available
- **WHEN** no count exists for a gate
- **THEN** a per-class default volume is used and recorded as an assumption

### Requirement: Through and local trips
Demand SHALL distinguish trips passing through the area (gate to gate) from trips that start or end inside it.

#### Scenario: Through trip
- **WHEN** a flow has both origin and destination at gates
- **THEN** it is eligible to be counted as cut-through when it uses local streets

### Requirement: Mode per flow
Each demand flow SHALL carry a mode of car, bicycle or pedestrian, defaulting to car when absent.

#### Scenario: Loading older demand
- **WHEN** a demand file has no mode on its flows
- **THEN** all flows are treated as car trips

### Requirement: Walking and biking demand labeled as assumptions
Pedestrian and bicycle flows SHALL be synthesized from public data with every mode share, trip rate and trip-length value exposed in configuration and labeled as an assumption.

#### Scenario: Reading provenance
- **WHEN** someone reads the demand provenance
- **THEN** walking and biking volumes are stated to be assumptions, not counts

### Requirement: Routable flows only
Demand SHALL contain only flows whose destination is reachable from the origin in the baseline network.

#### Scenario: Exit-only gate
- **WHEN** a gate is exit-only
- **THEN** no flow originates there

### Requirement: Demand accounting
Freeway ramp trips SHALL equal the sum of ramp volumes (ADT x K x period factor) at the mainline gates, a Caltrans ramp count SHALL be used once however many network ramps alias to it, and cutting the flow list to its size limit SHALL preserve the volume of every origin and destination within its class (ramp, gate to gate, local).

#### Scenario: Ramp totals
- **WHEN** the demand builder finishes
- **THEN** its log shows the modeled off-ramp and on-ramp trips next to the sums of ramp ADT x K, and they agree within 5%

#### Scenario: Gate inflow
- **WHEN** a gate has a count-based target
- **THEN** the modeled inflow and outflow at the gate are within 10% of the target after the count fit, except where the fit report lists the gate as in conflict with another count

### Requirement: Demand audit
The demand builder SHALL write an audit file that classifies the offered car trips of each period by their relevance to the study area and checks the flow at each side of the model against the lanes there.

#### Scenario: Relevance of trips
- **WHEN** the builder finishes
- **THEN** the audit splits the trips into those whose free-flow route touches the study area or its bounding streets, those that come within 400 m of it, and those that stay farther away

#### Scenario: Gate table
- **WHEN** a contributor opens the audit
- **THEN** every surface gate shows its street, class, basis (DATA or ASSUMPTION), daily volume used, peak target and modeled volume in and out, lane capacity and the share of its trips that come within 400 m of the study area

#### Scenario: Cordon check
- **WHEN** the builder finishes
- **THEN** the audit shows, for each side, the modeled inflow and outflow against the lanes times the measured signalized lane capacity, the gate directions above their own capacity and the volume above it

### Requirement: Peripheral trips stay as background load
Gate-to-gate trips that never come within 400 m of the study area SHALL be kept, and a gate's modeled volume SHALL be capped at the smaller of its target and its lane capacity by removing that gate's peripheral gate-to-gate trips only.

#### Scenario: Gate above its lane capacity
- **WHEN** the volume at a gate exceeds its lane capacity
- **THEN** the excess is taken from the gate's peripheral through trips, and any excess that remains is logged

### Requirement: Corner-clipping pairs are dropped
Through pairs whose gates are less than 600 m apart along the model perimeter, or whose free-flow route stays within 300 m of the model edge, SHALL NOT be generated, and the builder log SHALL state the volume each rule removed.

#### Scenario: Corner clipping
- **WHEN** a through trip enters and leaves the model at gates 300 m apart along the perimeter
- **THEN** it is not generated and its volume is counted in the builder log

### Requirement: Counts win over assumptions
After the count fit, ramp totals at counted ramps SHALL be within 5% of ADT x K, and a counted gate SHALL fall more than 10% below its count only where a count at another place on its paths conflicts with it; the fit report SHALL list every station outside its tolerance and name the assumption that gave way.

#### Scenario: Two gates carrying one street count
- **WHEN** two gates on one street each take the full count of a Caltrans station that lies inside the model area
- **THEN** the station keeps its count, the two gates fall below theirs, and the fit report lists both gates as outside their tolerance

### Requirement: Class defaults from counts
The default ADT of a gate class without a count SHALL be the median ADT of the counted streets of that class when at least three exist, and the documented value otherwise; no global factor SHALL scale the assumed gates.

#### Scenario: Class with three counted streets
- **WHEN** three or more counted streets have the class of an uncounted gate
- **THEN** the gate takes their median ADT and the build log lists the streets and values

### Requirement: Counted gates keep their counts in the balancing step
When the through inflow supply and outflow demand differ, the demand builder SHALL scale the assumed gates and leave the counted gates at their targets, unless the counted volume alone exceeds the other side.

#### Scenario: PM peak surplus of outflow
- **WHEN** the residual outflow demand exceeds the inflow supply
- **THEN** the outflow of counted gates stays at the count and the assumed gates' outflow is scaled down

### Requirement: Count scaling without a clamp
The scale factor that fits walking and biking volume to the counts at the counted intersection SHALL NOT be clamped, and SHALL be applied so that the persons passing that intersection in the final flow list equal the count within 2%.

#### Scenario: Prior far from the count
- **WHEN** the unscaled bicycle volume at the counted intersection is ten times the count
- **THEN** the factor is about one tenth and the final flow list matches the count

### Requirement: Demand is fitted to link counts by assignment
The demand builder SHALL assign every car flow of a period to its free-flow shortest path using the simulator router's generalized cost and scale the origin-destination flows until the assigned volumes match the count targets. Pedestrian and bicycle flows SHALL NOT change, and the method SHALL cite verified entries of `docs/references.md`.

#### Scenario: Router cost
- **WHEN** the builder assigns a flow
- **THEN** the path cost is link time, turn and control penalties and the perceived-cost factor of local streets, and the path respects one-way links and the turn bans of the period

#### Scenario: Station fit table
- **WHEN** the builder finishes
- **THEN** `data/demand/<area>.fit.md` lists, for every period and station, the target, the assigned volume before the fit, after the fit and final, and the ratio

### Requirement: Counts are link targets
Every count the pipeline holds (gate counts, turning-movement legs, Caltrans AADT stations inside the model, ramp ADT) SHALL be a target volume on directed links, or on the trips generated at or absorbed by a gate, with K and the directional split documented as for the gates.

#### Scenario: Ramp station
- **WHEN** a ramp has a published ADT
- **THEN** the volume on its freeway-class link is a target of ADT x K x the period factor

### Requirement: Bounded factors and the median rule
Each flow's cumulative factor SHALL stay within configured bounds, flows that touch no counted link SHALL take the median factor of the counted flows of their type, and the report SHALL give the distribution of the factors and the number of flows at each bound.

#### Scenario: Flows at bounds
- **WHEN** the fit stops
- **THEN** the report gives the factor percentiles, how many flows sit at the lower and the upper bound, which stations no flow crosses, and how much demand each step removed by flow type

#### Scenario: Uncounted flows
- **WHEN** a flow passes no counted link
- **THEN** it takes the volume-weighted median factor of the counted flows of its type (through, local or ramp), and the rule is a config setting

### Requirement: Capacity sanity guard
After the count fit no uncounted link SHALL carry more than 110% of its capacity, taken from the validation suite's measured values per lane or per approach by the control at its end node and held in the area config. Counted links SHALL be exempt and a count SHALL win a conflict with the guard. The report SHALL say the guard is an assumption and list the links that bound.

#### Scenario: Link above capacity
- **WHEN** a free-flow assignment puts 1,200 veh/h on an all-way-stop approach whose capacity entry is 473 veh/h per approach
- **THEN** the flows using it are scaled down toward 520 veh/h unless a count on the same flows prevents it, and the report lists the link, its rule, its capacity and the volume before and after

### Requirement: The fit stops on a criterion and names the stations it cannot meet
The count fit SHALL stop when every count station that can still move is within a configured tolerance, or when the worst error of those stations no longer improves, and the report SHALL give the iterations used, the reason it stopped and the final worst error. A station whose flows sit on the bound it would need to move, or that is held off its target by another station that shares its flows or by the capacity guard, SHALL be listed with the stations that pull the same flows the other way.

#### Scenario: Two counts that cannot both hold
- **WHEN** two stations share most of their flow and their targets differ by more than the tolerance
- **THEN** the fit stops without using the iteration limit and the report lists both with their errors and the volume they share

#### Scenario: A count on a bound
- **WHEN** a station needs flows that already sit on the lower bound
- **THEN** it is excluded from the stopping test and listed with the share of its volume that is pinned

### Requirement: Gates that split one count are one station
Gate nodes of one street that lie close together and take their volume from the same count SHALL be a single station on the group's generated and absorbed trips, so the fit may move volume between them.

#### Scenario: Two gates on one road
- **WHEN** two gate nodes of Tunnel Road 114 m apart take halves of one Caltrans count
- **THEN** the fit has one entering and one leaving station for the pair with the full count as target

### Requirement: Observed route shares are soft constraints
The area's targets file SHALL be able to constrain the fit with the share of trips on a select link that have a freeway origin or destination and the share of trips on the ramps that also use a named street, each as a ratio constraint with a configured weight below the counts. Street names, blocks and sides SHALL come from the targets file, not from code.

#### Scenario: Update rule
- **WHEN** a share's modeled value differs from its target
- **THEN** flows in its numerator are scaled by (target / modeled) and the rest of its denominator by ((1 - target) / (1 - modeled)), each to the power of the constraint weight

#### Scenario: Share and count together
- **WHEN** a count on a link and a share on the same link disagree
- **THEN** the count wins in proportion to its larger weight and the report shows the residual of each

#### Scenario: Report
- **WHEN** the builder finishes
- **THEN** the report gives each share before the fit, after the count-only fit and final, and says so when the shares are disabled

### Requirement: The assignment follows the simulator's route choice and restrains capacity
The static assignment SHALL choose routes like the simulator's drivers: each draw samples a perceived cost for every link and movement, normal with mean the cost and variance `dispersion` times the cost (the simulator's route-choice dispersion), truncated at zero, and loads every flow on its shortest path over movements on that draw (probit loading [Sheffi1985] ch. 11.2). It SHALL be able to average several passes over link costs that grow with volume over capacity (method of successive averages, BPR form of the volume-delay function, capacities from the validation suite), citing verified entries of `docs/references.md`.

#### Scenario: Loaded short route
- **WHEN** a flow's short route is loaded beyond its capacity and a longer route is a little more costly
- **THEN** the averaged assignment puts part of the flow on the longer route and conserves the volume

#### Scenario: Light load
- **WHEN** the volume is far below capacity and the dispersion is zero
- **THEN** the whole flow stays on the short route

### Requirement: Ramp trips are drawn per ramp
The surface end of a freeway-ramp trip SHALL be drawn from the ramp's own volume, bearing and access time (an exponential decay in the router's cost from the surface end to the ramp), and sent to the mainline gate or gates that ramp reaches, so that ramps far apart that share a mainline gate do not share a pool of trips.

#### Scenario: Two ramps on one gate
- **WHEN** two on-ramps 3 km apart both reach the same mainline gate
- **THEN** each draws its trips near itself and the trips of one do not fill the other

### Requirement: A count is used once
Every fit station SHALL name the source records its target comes from (a turning-movement leg or a Caltrans station, with a direction) and the share of the record it carries. When a gate station and a link station carry the same record in the same direction, the link station SHALL be kept and the gate station dropped, with a note. The build SHALL fail when the shares of one record add to more than one across the stations.

#### Scenario: Tunnel Road
- **WHEN** the Caltrans AADT of Tunnel Road is both the count of the Tunnel Road gates and an in-area station
- **THEN** one station remains, on the link, and the gate group has no station of its own

### Requirement: Measured link delays can feed the assignment
When the file named by `countFit.assignment.measured.file` exists for the same network, the static assignment SHALL add the simulator's mean delay per vehicle on each link (less the control delay the router already adds), times `countFit.assignment.measured.weight` (1 when omitted), to the free-flow cost. Without the file it SHALL use free-flow and BPR costs.

#### Scenario: File absent
- **WHEN** the file does not exist
- **THEN** the assignment uses free-flow and BPR costs

#### Scenario: Damped step
- **WHEN** the config sets `weight` to 0.5
- **THEN** each link's cost carries half of its measured delay, and the fit report states the weight

### Requirement: The cost loop averages and stops on a measure
`tools/cost-loop.ts` SHALL average the measured costs across iterations by the method of successive averages, take each iteration's costs as means over several seeds, report the relative gap of the costs and the share of links whose cost changed by under 1%, and stop on a gap threshold or an iteration limit. It SHALL keep an iteration only if it improves the headline-share error while the PM peak stays stable under the stability rule, and skip with a message when the binary is not built.

#### Scenario: No binary
- **WHEN** `target/release/calibrate` does not exist
- **THEN** the loop exits without error and the build keeps its free-flow and BPR costs

#### Scenario: Iteration that loses stability
- **WHEN** an iteration makes the PM peak unstable under the stability rule or does not improve the share error
- **THEN** the loop restores the demand built without measured delays and records why

### Requirement: Validation stations are held out and reported separately
When `countFit.validation` is enabled, the build SHALL mark about a quarter of the count stations as validation-only, deterministically, with at least one per corridor, fit once without them, write that fit as the cross-validation demand with the same ramp split and intent annotation as the shipped demand, and ship the demand fitted on every count. A station whose target is derived from a daily total SHALL NOT be validation-only (see "Derived targets are fitted in both views"). The cross-validation demand SHALL be removed when the build skips the cross-validation fit.

#### Scenario: Corridor coverage
- **WHEN** the hold-out is selected
- **THEN** every corridor has at least one validation station and the same stations are chosen on every build, except that a corridor made only of derived targets has none

#### Scenario: Same model
- **WHEN** a simulator run uses the cross-validation demand
- **THEN** its off-ramp flows carry the ramp movement and its flows carry their intent, as in the shipped demand

### Requirement: Implied select-link volumes
When the targets file has ramp via-street shares and select-link freeway shares for the same street, the build SHALL derive the street's implied peak-hour volume from the ramp count, the via-street share and the freeway share, compute it under both readings of the ramp share's denominator, print the arithmetic in the fit report, and add the midpoint as a soft volume constraint with weight below the counts, labeled DERIVED.

#### Scenario: Report
- **WHEN** the fit report is generated
- **THEN** each implied volume shows its range, its target and the modeled volume before and after the fit

### Requirement: A resident volunteer count enters the fit as count stations
The demand build SHALL read a manual turning-movement count file and map each counted block, by street name, the names of its two cross streets and its direction, to a directed network link. Mapped blocks SHALL be link stations; turning movements that turn from one street onto another and whole-street route counts SHALL constrain the share of a flow's assigned routes that take them. Unmapped blocks SHALL be listed with the reason.

#### Scenario: Blocks mapped
- **WHEN** the build reads the Rockridge count
- **THEN** the fit report states how many counted block values were mapped, how many stations were fitted and how many were held out, and lists each unmapped block with its reason

#### Scenario: A movement constraint
- **WHEN** a counted movement from street A onto street B is a constraint
- **THEN** the assignment records, for every flow, the share of its routes that go from the link of A directly onto the link of B, and the fit scales the flows that take it toward the counted volume

#### Scenario: Weights follow certainty
- **WHEN** a reading is marked uncertain, or a target is the PM count scaled to midday
- **THEN** its weight is the configured fraction of the weight of a measured block, and the report states the tolerance for one day and one hour

### Requirement: Local trip rates follow the count's trip ends
When the count implies trip ends inside the study area, the build SHALL scale the trip rates of the study-area blocks so that the external ends they offer equal those ends, per counted period, capped at `maxScale`. A period without a count SHALL take the mean of the counted periods' factors and be labeled an assumption.

#### Scenario: Offered ends equal the counted ends
- **WHEN** the count implies 927 destinations inside the study area in the PM peak (vehicles entering less the cars that drive a whole counted street)
- **THEN** the offered external destination ends of the study-area blocks sum to 927 before the fit, and the fit report lists implied ends, offered ends and factors

### Requirement: Interior blocks are held out in a fixed pattern
Every `holdoutEvery`-th counted block along each street and direction, ordered along the street, SHALL be validation-only (not the last block of a run and never a block with an uncertain reading). Movement and route counts that touch a held-out block SHALL be left out of the cross-validation fit; on a street with three or more counted blocks the pattern withholds every whole-street route of that street. The report SHALL give GEH and size-band shares for interior blocks and for the other stations separately, fitted and held out.

#### Scenario: Out-of-sample interior blocks
- **WHEN** the cross-validation fit runs without the held-out blocks
- **THEN** the held-out interior blocks are scored on that fit, apart from the arterial, ramp and gate stations

### Requirement: A count station sits on the street its record counts
A state highway count SHALL constrain the highway's own links on the side of the cross street the record names (back or ahead), and SHALL NOT be applied to the cross street. A gate without a count of its own street SHALL take the class default as an ASSUMPTION.

#### Scenario: Highway count named after a cross street
- **WHEN** a Caltrans record for SR-13 is described as "Claremont Avenue" with an ahead AADT
- **THEN** the station is the block of Ashby Avenue on the ahead side of Claremont Avenue, and the Claremont Avenue gate keeps its class default

### Requirement: Published intersection counts enter the fit as count stations
The demand build SHALL read peak-hour turning-movement counts of intersections from a data file that names each count's source, date, location, legs and volumes by approach and movement. Each leg SHALL become a station for the volume entering and one for the volume leaving, and each left or right turn at or above a configured volume SHALL become a movement constraint at a lower weight. A period without a count SHALL get no target.

#### Scenario: A counted intersection
- **WHEN** the file holds the PM approach volumes of a four-leg intersection inside the model
- **THEN** the fit has an entering and a leaving station for each leg and a movement constraint for each turn of at least the configured volume

#### Scenario: A leg that is not in the network
- **WHEN** no link of the leg's street ends within the configured distance of the count's location on the leg's bearing
- **THEN** that leg's volume is not used and the fit report says so

### Requirement: A counted hour on a ramp replaces its ADT times K
Where a leg of a counted intersection is a freeway ramp that also has a published ADT, the station from the count SHALL replace the station from the ADT times the assumed peak-hour factor, with the ramp weight, and the fit report SHALL state both values. In a period the count does not cover, the ramp SHALL keep its ADT-based target scaled by the ratio of the count to the ADT-based value in the PM peak, labeled as an assumption.

#### Scenario: Off-ramp with a count
- **WHEN** an off-ramp has an ADT-based PM target of 1,278 veh/h and a counted PM peak hour of 1,024
- **THEN** the fit targets 1,024 on the ramp link and the report notes the replaced value

### Requirement: A census block loads the junctions around it
The demand build SHALL assign the resident workers and jobs of a census block in equal parts to every non-gate node on a residential street within a configured distance of the block's centroid, and to the nearest such node when none is that close. The distance is an assumption.

#### Scenario: Block between four corners
- **WHEN** four residential-street junctions lie within the distance of a block's centroid
- **THEN** each takes a quarter of the block's trip ends

### Requirement: Fit report within the file size limit
The fit report SHALL write the station tables of each period to a file of their own and point to them from the main report.

#### Scenario: Three periods
- **WHEN** the build writes the fit report for three periods
- **THEN** there are three station files and the main report names them

### Requirement: Census blocks load their own side of the study-area boundary
When `local.sideRule` is set, a census block SHALL load only nodes on the same side of the study-area boundary as its centroid, and the trip ends the volunteer count implies SHALL scale only blocks inside the study area.

#### Scenario: Block across a boundary street
- **WHEN** a block lies north of Alcatraz Ave and a study-area corner node is within the spread radius
- **THEN** the block does not load that corner

### Requirement: Assumed movement flows are chosen from the seed table
When `assumedMovementFlows` is enabled, the demand builder SHALL give each configured counted turning movement flows from the seed table whose route through it costs at most the configured detour limit times their best route at free flow, without a loop. It SHALL split the movement's station target over them in proportion to their seed volume.

#### Scenario: Movement the router never picks
- **WHEN** a counted movement of 131 veh/h is crossed by 13 veh/h of the table because the router prefers other routes
- **THEN** the build adds flows through it that total 131 veh/h, each carrying a `via` movement

#### Scenario: Through share
- **WHEN** the movement has a configured through share of 0.62
- **THEN** 62% of its volume goes to candidates with no end in the study area and the rest to candidates with an end inside

#### Scenario: No area-specific code
- **WHEN** the movement is named in the area config
- **THEN** no street name appears in the builder code

### Requirement: Assumed movement flows are held in the fit and labeled
The count fit SHALL hold the volume of every flow that carries `via`, so the other flows are fitted to the counts less the assumed ones. The configuration, the fit report, the demand provenance and the calibration record SHALL label the flows an ASSUMPTION and give the through and local volumes and the largest origins and destinations. A movement SHALL declare in `sharesFrom` the whole-street route counts its intent shares derive from. In the training view the movement SHALL be kept whenever its own turn count is not withheld, with the first link of its whole street resolved from the topology. When a declared source is withheld, one neutral intent (share 1 over the union of the intents' groups, split by seed volume, ASSUMPTION) SHALL replace its intents, so no share derived from a withheld count is used.

#### Scenario: Fit report
- **WHEN** the demand is built with an assumed movement
- **THEN** the fit report lists the counted volume, the candidates, the assumed flows, the through and local veh/h and the detour of the pairs used

#### Scenario: Withheld route count in training
- **WHEN** the training view withholds the whole-street route count a movement declares in `sharesFrom`
- **THEN** the movement stays, its intents are one neutral intent, and changing the configured shares does not change the training flows

### Requirement: Census blocks next to the study area take the study area's trip-rate factor
When `local.countCalibration.neighborM` is set, census blocks whose loading node lies outside the study area and within that distance of it SHALL take `neighborScale` times the study-area factor on their trip ends, and the report SHALL say so.

#### Scenario: Block across Alcatraz Ave
- **WHEN** a block lies within the neighbor distance of the study area, across its boundary
- **THEN** its trip ends are scaled by the study area's factor times `neighborScale`

### Requirement: The cost loop can keep an iteration for the counted off-ramps
With `--objective ramp` the cost loop SHALL keep an iteration only when the PM peak holds its mean removal limit (below 1.0 per hour over the ten seeds), the counted off-ramps move toward their counts by at least 25 veh/h on average and the headline-share error is not worse by more than 0.5 points. Otherwise it SHALL restore the demand without measured delays, and the report SHALL list the ramp count error of every iteration.

#### Scenario: Unstable iteration
- **WHEN** an iteration with measured delays removes 7.9 vehicles per hour in the PM peak
- **THEN** it is not kept, the delays file is removed and the demand is rebuilt with free-flow and BPR costs

### Requirement: Approach groups name where through cars come from and go to
The area config MAY define `approachGroups`: ordered rules that place each gate outside the study area in a named group by street names, road classes, entry or exit role and compass sector, plus overrides and named sets. Every gate SHALL fall in a group, and a node that is not a gate SHALL take the group of the nearest surface gate. The demand build SHALL write the groups to `data/demand/<area>.groups.json`. No street name SHALL appear in code.

#### Scenario: Gate placed by rule
- **WHEN** a gate carries Telegraph Avenue links and lies in the north sector
- **THEN** it belongs to the first group whose rule matches those names and that sector

#### Scenario: Gate no rule matches
- **WHEN** a gate matches no rule and has no override
- **THEN** the build stops and lists the gate

### Requirement: Assumed movements can carry intents
An assumed movement MAY list `intents`, each with a label, an origin group, a destination group and exactly one of a share of the movement's counted volume or a PM volume in veh/h. The candidates of an intent SHALL be the seed flows between its groups that pass the detour limit and the loop rule, and its volume SHALL be split over them in proportion to their seed volume.

#### Scenario: Intent restricts the pairs
- **WHEN** an intent runs from a Telegraph Ave group to the SR-24 on-ramp groups
- **THEN** only seed flows from nodes of the first group to nodes of the second are given its volume

#### Scenario: Closed movement
- **WHEN** an intervention closes a movement that carries assumed flows
- **THEN** the simulator routes those trips by the plain route (unchanged from round 20)

### Requirement: Intents stay within the count and are not counted twice
The intents of a movement SHALL NOT add up to more than its counted volume. The plain flow of each pair SHALL give up the trips its assumed flow carries, never more than 80% of it, and the report SHALL state the amount.

#### Scenario: Intents exceed the count
- **WHEN** the intents of a 76 veh/h movement add up to 90 veh/h
- **THEN** the build stops with an error

#### Scenario: Same pair, plain and assumed
- **WHEN** an assumed flow of 30 veh/h runs between the origin and destination of a plain flow of 100 veh/h
- **THEN** the plain flow starts the fit at 70 veh/h

### Requirement: Assumed intents are labeled
The configuration, the fit report, the demand provenance and the calibration record SHALL label every intent flow an ASSUMPTION and give each intent's volume, candidates, flows kept and the volume taken from plain flows.

#### Scenario: Fit report
- **WHEN** the demand is built with intents
- **THEN** the fit report has an intents table per movement and period

### Requirement: Assumed flows carry their detour tolerance and alternatives
The demand builder SHALL write `via.maxDetour` on each flow with `via`, equal to the configured `maxDetour` of its movement, and, when the movement has intents, `via.alternatives`: the other configured movements that have an intent whose origin set and destination set (sets expanded) contain the origin group and the destination group of the flow's pair, in configuration order. The match is on the pair, so intents of two streets that name a set and one of its members are alternatives of each other. No street name SHALL appear in code. Config, fit report, provenance and README SHALL label both an ASSUMPTION. Volumes SHALL NOT change.

#### Scenario: Parallel turn family
- **WHEN** two movements on parallel streets have intents with the same origin and destination groups
- **THEN** each flow of one lists the other movement as an alternative

#### Scenario: Intents that name a set and a member
- **WHEN** one movement has an intent from the set `west-side` and the other has intents from `telegraph-north` and `west-side-other`, which together are the members of that set
- **THEN** a flow whose origin is in a member lists the other movement as an alternative

#### Scenario: Movement without intents
- **WHEN** a movement has no intents
- **THEN** its flows carry `maxDetour` and no alternatives

### Requirement: Count stations carry the year of their source
Every count station SHALL carry a source id and the count year of its source, derived from provenance (the year in a file name, a count date, the latest year of a published ramp row, the Caltrans count year in the config). A station whose year is not known SHALL have year null and SHALL be treated as old.

#### Scenario: Averaged counts
- **WHEN** a station averages counts of 2018, 2018, 2019 and 2021
- **THEN** its year is the mean, 2019.0

#### Scenario: No known year
- **WHEN** a source has no date in its provenance
- **THEN** the station has year null, the reports say so, and the recency rule uses its last band

### Requirement: The fit weights stations by the age of their count
The demand fit SHALL multiply each station's weight (and period weight) by the weight of the first band of `countFit.recency.bands` whose `maxAgeYears` is at least the station's age, the age being `referenceYear` minus the count year. A band weight of 0 SHALL take the station out of every fit and report it as held out. The reference year, the bands and the weights SHALL come from the area config and be labeled ASSUMPTION. No street, source or area name SHALL appear in code.

#### Scenario: Old counts at half weight
- **WHEN** the last band has weight 0.5 and a station's age exceeds the earlier band edge
- **THEN** its weight is half its configured weight and recent stations keep theirs

#### Scenario: Held-out-only
- **WHEN** the last band has weight 0
- **THEN** those stations are not constraints in the shipped fit or the cross-validation fit and are scored as held out

### Requirement: Growth from the count year only with a published rate
`countFit.recency.growthPerYear` MAY map a source id to an annual rate; the target of each station of that source SHALL be multiplied by (1 + rate) to the power of its age. The config SHALL NOT set a rate without a verified published source for it.

#### Scenario: No rate
- **WHEN** a source has no entry
- **THEN** its counts are used as published

### Requirement: A slip link counts on the legs it joins
For a counted intersection leg, an unnamed one-way link that leaves the leg's street where the leg's approach link starts, or joins it where the leg's exit link ends, with its other end within the node radius of the intersection, SHALL be part of the leg's links when its far end reaches another leg of the same count. A movement that can use such a link SHALL NOT be a movement constraint, and the report SHALL say so.

#### Scenario: Right-turn slip
- **WHEN** a slip leaves the east leg upstream of the signal and joins the north leg downstream of it
- **THEN** the east entering and north leaving stations include the slip link and the east-to-north movement has no station

#### Scenario: Slip of a neighboring junction
- **WHEN** a slip leaves the south leg's street within the node radius but ends on a node that no other leg of the count uses
- **THEN** the south leg's stations do not include the slip link

### Requirement: Through intents are data
The area config MAY define `throughIntents`: an ordered list of reasons, each with an id, a label, `fromGroups`, `toGroups`, an optional `avoids`, a basis of `observed` or `assumed`, and a note. The demand build SHALL write the list as `intents` in the demand file and set `intent` (the list index) on each car flow whose origin group and destination group are the first reason's. It SHALL stop on an unknown group, a repeated id or a missing field, and SHALL NOT change any volume.

#### Scenario: First match wins
- **WHEN** a flow's groups fit two reasons
- **THEN** its `intent` is the earlier one

#### Scenario: No match
- **WHEN** no reason fits
- **THEN** the flow has no `intent`

### Requirement: Off-ramp flows carry the ramp the count fit gave them
When `ramps.choice.enabled` is set, the builder SHALL divide each car flow from a freeway mainline gate to a surface node over the off-ramps its final static assignment uses, in proportion to the shares, and write the ramp movement as the `via` of each part (with `maxDetour` and the flow's other ramps as `alternatives`). The flow's total volume SHALL not change. Config, fit report and README SHALL label the choice an ASSUMPTION, and no street name SHALL appear in code.

#### Scenario: Flow over two ramps
- **WHEN** the final assignment of a flow of 80 veh/h uses ramp A with share 0.75 and ramp B with share 0.25
- **THEN** the builder writes two flows of 60 and 20 veh/h with the movements onto A and B, each listing the other as its alternative

#### Scenario: Ramp below the minimum share
- **WHEN** a ramp carries less of a flow than `minShare` (0.05 against 0.1)
- **THEN** the ramp is dropped and the flow has one part, on the other ramp, at the whole volume, with no alternative

#### Scenario: Flow that uses no ramp
- **WHEN** the assignment of an off-ramp flow touches no off-ramp link, or the flow already has a `via`
- **THEN** the flow keeps its volume and gets no ramp movement

### Requirement: Ramp counts can be exempt from the recency weights
The recency rule SHALL leave the weight of a station at its full value when `countFit.recency.exemptRamps` is set and the station is a Caltrans ramp row or a ramp leg of an intersection count, whatever its age. The reports SHALL still list the station under its source and count year.

#### Scenario: Old ramp leg
- **WHEN** a ramp leg of a 2013 intersection count and a plain leg of the same count are weighted with the 10-year band and an old weight of 0.5
- **THEN** with `exemptRamps` the ramp leg keeps its weight and the plain leg takes 0.5, and without it both take 0.5

### Requirement: An intent can require the whole-street route
An assumed movement MAY name a whole-street route of the volunteer count (`wholeStreet`), and an intent of it MAY set `wholeStreet`. The candidates of such an intent SHALL be the seed flows whose route to the movement enters the route at its first link. The intent's volume SHALL still be split over its candidates by seed volume and the intents of the movement SHALL still add up to at most its counted volume.

#### Scenario: Entry at the first link
- **WHEN** two seed flows can make the movement and only one reaches it over the route's first link
- **THEN** only that flow takes the intent's volume

#### Scenario: No flow enters at the first link
- **WHEN** no candidate enters the route at its first link
- **THEN** the intent has no flows and the report says no candidate drives the whole street

### Requirement: Derived targets are marked
A count station whose target in a period is another period's count times a factor SHALL list that period in `derived` in the station file. This covers the AM and midday targets of ADT-based and gate stations, of ramps with no count in the period, and of turning-count legs counted in the PM only. This per-period list is separate from the derived targets of "Derived targets are fitted in both views", which are stations whose source is a daily total; a station can be both.

#### Scenario: Midday
- **WHEN** a station's midday target is its PM count times the period ratio
- **THEN** the station lists `midday` as derived

#### Scenario: Turning-count leg counted in the PM only
- **WHEN** an Oakland turning-movement count gives one PM hour and the AM and midday leg targets are that count times the period factors
- **THEN** the station lists `am_peak` and `midday` as derived

### Requirement: Uncounted entries are filled for the local trip rates
When an entry or exit of the volunteer count has no count in a period but has one in the other, the trip-end estimate of the period SHALL use the other period's count times the ratio of the totals over the entries counted in both, SHALL NOT count it as zero, and the fit report SHALL list the entries filled and the ratio. The fill is an ASSUMPTION.

#### Scenario: Telegraph Ave entries in the AM
- **WHEN** five Telegraph Ave entries are counted in the PM only
- **THEN** their AM volumes are their PM volumes times the AM-to-PM ratio of the entries counted in both

### Requirement: A counted turn is not overshot by plain flows
After the intent flows are placed, plain seed flows whose best route through an assumed movement costs at most `naturalDetour` times their best route SHALL give up volume until the movement carries no more than its count (what the pinned flows leave of it, not below zero). The report SHALL give the volume before and after.

#### Scenario: Count fully assigned
- **WHEN** the intents of a movement carry its whole count
- **THEN** the plain flows whose best route makes the turn start the fit at zero

### Requirement: Chained freeway links are one ramp
A freeway-class link that starts at a node touched by a surface link SHALL NOT be an off-ramp, and a ramp reached on one path through another ramp's last link SHALL NOT take a part of that flow.

#### Scenario: Ramp that passes a surface node
- **WHEN** a flow's path uses a ramp link and then a second ramp link that starts where the first ends
- **THEN** the flow carries one ramp movement and is not divided

### Requirement: Alternatives belong to through flows
`via.alternatives` SHALL be written only for flows with no end in the study area. A flow with an end in the study area SHALL fall back to its plain route.

#### Scenario: Resident trip
- **WHEN** an intervention blocks a movement used by a flow that starts in the study area
- **THEN** the flow takes its plain route and not the same turn on a parallel street

### Requirement: Movements below the fit minimum are shown as counted
A movement counted below `minMovementVeh` in a period SHALL be reported with its count, SHALL get no assumed trips in that period, and the Assumptions data SHALL give the count and the reason in `belowThreshold`.

#### Scenario: Colby St right turn in the AM
- **WHEN** the count shows 23 veh/h for a movement and the minimum is 25
- **THEN** the data shows 23 and says no trips are assigned because the count is below the fit minimum

### Requirement: The demand lists the freeway ramps and the reasons that name them
The builder SHALL derive the freeway ramps from the network in one place and write them into the demand file with an id, a kind, the surface node, the links and a plain label. The area config's `throughIntents` SHALL list the reasons in ordered sections, a reason MAY name a ramp or `other`, and the build SHALL stop on an unknown ramp or section. Flows SHALL carry an intent only for reasons that name no ramp.

#### Scenario: Chained ramp links
- **WHEN** an off-ramp is two freeway-class links joined at a node that touches no surface street
- **THEN** it is one ramp with both links

#### Scenario: Unknown ramp
- **WHEN** a reason names a ramp the network does not have
- **THEN** the build stops with a message naming the reason

### Requirement: A ramp is a chain of freeway-class links at a surface street
An on-ramp SHALL be a chain of freeway-class links entered from a surface street and an off-ramp one that ends at a surface street. Chained links SHALL be one ramp, and a chain between two surface streets SHALL NOT be a ramp.

#### Scenario: Connector between surface streets
- **WHEN** a freeway-class link runs from one surface street to another
- **THEN** no ramp is derived from it

### Requirement: Flows from a mainline gate that make an assumed movement make the ramp first
When the ramp choice is enabled, a flow from a freeway mainline gate that already carries an assumed movement SHALL be divided over the ramps its assignment uses like any other off-ramp flow, with the ramp as its first movement and its assumed movement as `via.then`.

#### Scenario: Assumed flow from a mainline gate
- **WHEN** an assumed flow from a mainline gate uses one off-ramp in its assignment
- **THEN** its `via` is the ramp movement and its `via.then` is the assumed turn

### Requirement: Count lineage and gate direction
The demand builder SHALL exclude held-out route diagrams from every derived training input, including trip-end scaling. A whole-street route that the training view withholds SHALL contribute a through volume of half the smaller of its entry-block and exit-block counts (ASSUMPTION: the midpoint of the feasible interval from zero to that minimum), and the indirect-through share SHALL take the same estimate when no route diagram is eligible. The training view SHALL NOT use the access-point count of an entry whose block it withholds. A gate matched to a counted leg SHALL map inflow and outflow by the direction of travel at the count and retain its directional source.

#### Scenario: Count outside the modeled boundary
- **WHEN** the south gate lies north of an intersection count on the same street
- **THEN** traffic departing that intersection northbound supplies the gate's inflow

#### Scenario: Held-out route changes
- **WHEN** only the observed volume in a held-out route diagram changes
- **THEN** neither the training trip ends nor the resulting training inputs change

#### Scenario: Every route withheld
- **WHEN** the training view withholds every whole-street route
- **THEN** the training through volume is half the smaller end-block count of each route, not zero, and it does not change with the withheld route counts or diagram totals

### Requirement: Joint route shares and final assignment
The assignment SHALL count the joint ramp-and-street event on the same sampled route. The fitted demand's counts, shares and route membership SHALL use an assignment of the volumes returned by the fit.

#### Scenario: Disjoint paths
- **WHEN** half of an OD's routes use a ramp and the other half use the measured street
- **THEN** zero of its routes use the street via that ramp

#### Scenario: Final update
- **WHEN** the final OD update changes the routes drivers take
- **THEN** its score and reported shares reflect those new routes

### Requirement: Pedestrian crosswalk count fitting
A pedestrian count at an intersection SHALL fit traversals of its crosswalks on the baseline walking graph. The builder SHALL report route coverage and the simulator SHALL provide actual crossings at the count location for comparison.

#### Scenario: Walk ends at a corner
- **WHEN** a pedestrian reaches an endpoint at the intersection without crossing the road
- **THEN** the trip contributes zero to the crosswalk count

### Requirement: Comparable observations for corridor fits
A fit of distinct through users on any portion of a corridor SHALL require a matching count of distinct trips with both ends outside the study area. Counts of individual blocks and full-length traversals SHALL remain separate. Measured route membership SHALL identify compatible inputs and detector semantics. The builder SHALL use static assignment when that evidence is absent.

#### Scenario: Historical corridor proxy
- **WHEN** the only observations are block counts, whole-street traversals and cars ending along the corridor
- **THEN** the fit uses the comparable observations and leaves the distinct through-user total unconstrained

### Requirement: Measured control delay replaces the constant per approach
The static assignment SHALL accept a measured control delay per approach link and period. A measured value SHALL replace the constant of the approach's control type in the cost of every movement that leaves the approach. An approach without a value SHALL keep the constant, and an approach with no control delay SHALL ignore a value.

#### Scenario: A measured delay changes the route
- **WHEN** two otherwise equal paths differ only in a signal approach, and the measured delay of that approach is below the signal constant
- **THEN** the assignment loads the path through the signal

#### Scenario: No measurement
- **WHEN** an approach has no measured value
- **THEN** its movements cost what they cost with the constants

### Requirement: Control delay is measured from baseline runs
The measured value SHALL be the flow-weighted mean delay per car on the approach link over the kept seeds, less the flow-weighted median delay of links that end at no control and carry no hump, floored at zero. Only approaches with at least 20 veh/h on average over the seeds SHALL have a value (ASSUMPTION: the cut `tools/node-delays.ts` uses).

#### Scenario: Approach with too few cars
- **WHEN** an approach carries under 20 veh/h on average over the seeds
- **THEN** the file has no value for it and the assignment uses the constant

### Requirement: A control delay file names what it was measured on
A control delay file SHALL record the area, the demand view, the network hash, the demand hash, the simulator fingerprint, the seeds and the run length. The measuring tool SHALL refuse reports whose manifest names another demand or network, or more than one simulator fingerprint.

#### Scenario: Reports of another demand
- **WHEN** a seed report names a demand other than the one given to the tool
- **THEN** the tool stops without writing a file

### Requirement: The demand build checks the control delay file
The demand build SHALL use a file only when its area, view, network hash and simulator fingerprint equal the build's. Otherwise it SHALL use the constants, print a warning and name the mismatch in the fit report. A missing file SHALL change nothing.

#### Scenario: File measured on another network
- **WHEN** the network hash in the file differs from the network the build reads
- **THEN** the build uses the constants, warns, and the fit report states the mismatch

#### Scenario: Training view
- **WHEN** the build is the training view of the validation split
- **THEN** it reads the training file, which was measured on training-view demand only, so no held-out count informs any input

### Requirement: Measured control delay is off unless the area config names a file
The demand build SHALL read a control delay file only when the area's demand config names one under the count fit's assignment settings. Without that entry the build SHALL ignore every control delay file on disk and use the constants of the control types.

#### Scenario: Default build
- **WHEN** the demand config has no control delay entry and delay files exist in the data folder
- **THEN** the build output is the same as a build without those files

### Requirement: Stations that carry one source row can be one station over the sum of their links
When the area's demand config lists a link group, the stations it names SHALL be replaced by one station. Its links and detectors are the members' in order and its target in every period is the sum of the member targets. The fit and the scoring SHALL read it as one count over the sum of the flows on those links. With no link group in the config the stations and every output SHALL be unchanged, and the merge SHALL read no street names.

#### Scenario: One ADT row split over two ramps
- **WHEN** a config lists two on-ramp stations that took halves of one Caltrans row, and both are fitted
- **THEN** the station file has one station over both ramp links with the sum of the two targets, and the fit may place the row's flow on either ramp

### Requirement: A link group respects the frozen split
The merge SHALL run after the frozen validation split is applied and SHALL NOT change the split file. Members SHALL be link stations that share a source observation and have no link in common. The build SHALL stop when the members are on different sides of the split, when only some members are in the view, or when a member does not meet these conditions. A group none of whose members is in the view SHALL be left out with a note.

#### Scenario: Members on different sides of the split
- **WHEN** one listed station is held out and the other is fitted
- **THEN** the build fails with a message that names both and says the split is not re-frozen

#### Scenario: Group withheld in the training view
- **WHEN** the training view withholds the row that both members come from
- **THEN** neither member is in the view and the build notes that the group is left out

### Requirement: Stations the report binary exports can take simulated membership
When the area's demand config has a `countFit.throughTargets.simulatedMembership` entry, every fitted station that `calibrate --select-od` exports SHALL take its route membership from simulated trips in the membership file of its view: link stations with a detector list or counted at the block, and movement and route stations. A station without an export (a gate total) SHALL keep static membership. With no entry the stations, the membership and every output SHALL be unchanged.

#### Scenario: Rule on
- **WHEN** the config has the entry and its membership file matches the build's evidence
- **THEN** the fit report lists, per period of the file, how many fitted stations took simulated membership and how many runs the file pools

#### Scenario: Rule off
- **WHEN** the config has no entry
- **THEN** the demand file of each view is byte-identical to the build before this change

### Requirement: The station set is chosen without reading names or counts
The stations that take simulated membership SHALL be chosen from the stations file and the frozen split alone. The choice SHALL read no street name, station name or count value, and the entry SHALL replace the `measuredStations` list while it is present.

#### Scenario: Renamed stations
- **WHEN** every station is renamed and every target rescaled
- **THEN** the rule selects the same number of stations

### Requirement: The training view's membership comes from training-view runs only
The membership file of the training view SHALL be pooled only from runs of the training demand and SHALL name no station that the frozen split withholds, in its pair lists or in its list of stations without trips. Its pair list SHALL contain only pairs that a kept station used. The loop SHALL NOT change the split file.

#### Scenario: Run of the wrong view
- **WHEN** a seed run made on the shipped demand is offered to the training view's pool
- **THEN** the pool is refused with the view named

#### Scenario: Withheld station in a pooled file
- **WHEN** a pooled training file would name a withheld station
- **THEN** the loop stops before writing it

### Requirement: Station choice and the stop rule read no held-out result
The loop SHALL NOT read an assessment, a held-out score or a count value to choose stations or to stop. Its stop rule SHALL use simulated flows only.

#### Scenario: Stop decision
- **WHEN** the loop decides whether to run another pass
- **THEN** it compares simulated station and pair flows of two passes and reads no score

### Requirement: Iteration runs are pooled with equal weight
The loop SHALL pool the seed runs of every pass with equal weight, using the same number of seeds, at least two, in each pass. A station with no simulated trip in any pooled run SHALL keep its static membership and SHALL be listed in the file and in the loop's report.

#### Scenario: Unequal seed counts
- **WHEN** two passes carry different numbers of seeds
- **THEN** pooling is refused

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

### Requirement: A build that falls back to static membership stops the loop
After each build the loop SHALL read the fit report. From the second pass on the report SHALL carry the note that names the membership file and the view and, for each period of the file, a note whose run count and station count equal what the file holds. Otherwise the loop SHALL stop with the missing note named. The first pass SHALL build without a file and the report SHALL say so.

#### Scenario: Evidence does not match
- **WHEN** the build reports that the membership file lacks matching evidence
- **THEN** the loop stops instead of continuing on static membership

### Requirement: Uncounted gate totals can be held by one-sided ceilings
When the area's demand config has a `countFit.gatePriorTotals` entry and the stations of a period take simulated membership, the count fit SHALL first fit that period with static membership and no ceilings, and then add a one-sided ceiling station for each gate direction of a gate node that has trips and that no station of kind `gate` in the fit counts. With no entry every output SHALL be unchanged.

#### Scenario: Entry present with membership
- **WHEN** the config has the entry, the period takes simulated membership and a gate direction has no gate station
- **THEN** the fit holds that direction's total near its static-fit total, and a total below the ceiling is not pulled up

#### Scenario: Entry absent
- **WHEN** the config has no entry
- **THEN** the demand file of each view is byte-identical to the build before this change

#### Scenario: Entry present without membership
- **WHEN** the config has the entry and no membership file is in use for the period
- **THEN** the period's flows are identical to the build without the entry

#### Scenario: Gate with a gate station
- **WHEN** a gate direction is named by a gate station that is in the fit for the period
- **THEN** no ceiling station is made for it

### Requirement: Periods without simulated membership have no ceilings
In a period whose stations take static membership, no second fit SHALL run and no ceiling SHALL apply.

#### Scenario: Midday
- **WHEN** the membership file has no runs for a period
- **THEN** the period has no ceiling stations and its fit is the baseline's

### Requirement: The ceiling is the gate's static-fit total plus a tolerance
The ceiling of a station SHALL be the gate's car total in the static fit of the same view and period times (1 + tolerancePct / 100). The station SHALL act only while the assigned total exceeds the ceiling and SHALL have weight `weight`. Tolerance and weight SHALL be labeled assumptions. A ceiling station SHALL NOT change how flows that touch no count are treated.

#### Scenario: Ceiling value
- **WHEN** a gate has 150 veh/h in the static fit and the tolerance is 0
- **THEN** its ceiling is 150 veh/h

#### Scenario: Unconstrained flow
- **WHEN** a flow's only constraint is a ceiling station
- **THEN** it still takes the median rule for flows that touch no count

### Requirement: The ceilings hold on the final flows
After the fit, the median rule and the guard cut, the fit SHALL scale down the car flows of every ceiling gate direction whose total exceeds its ceiling by more than 0.1%, proportionally and alternating over origin and destination sides until none does, and SHALL report the volume removed and the fitted stations within tolerance before and after.

#### Scenario: Soft ceiling leaks
- **WHEN** a gate direction ends above its ceiling after the soft fit
- **THEN** its final total is at most 0.1% above the ceiling and the report states the volume removed

### Requirement: Ceiling stations read no count and are not scored
A ceiling station SHALL take its ceiling only from the static fit of the view being built. It SHALL NOT appear in the stations output file, in the validation split, among the stations scored by `calibrate` or `assess`, or among the stations the simulated membership rule selects.

#### Scenario: Stations output
- **WHEN** a build runs with the entry present
- **THEN** the stations file is byte-identical to the one the build writes without the entry

### Requirement: The fit report states what the ceilings did
With the entry present, the fit report SHALL list, per period, the number of ceiling stations, how many end above their ceiling, the sum of the excess, the five gates furthest above their ceilings with node and street, and the offered car demand of the static fit and of the final fit, in all and by flow type. It SHALL label the tolerance and the weight as assumptions.

#### Scenario: Report lines
- **WHEN** a build runs with the entry present
- **THEN** the report has one line per period with the ceiling station count, the count above ceiling and the excess in veh/h

### Requirement: The loop stops when offered demand outgrows the static fit
After each build from the second pass on, the loop SHALL stop with a non-zero exit, before running that pass's seeds, if the offered car demand of any view and period exceeds the static fit's by more than 3%.

#### Scenario: Growth past the limit
- **WHEN** a build offers 3.1% more car demand than its static fit
- **THEN** the loop stops before the seed runs and the message names the view, period and figures

### Requirement: The membership loop reports the ceilings
When the fit report carries the ceiling lines, the membership loop SHALL include, in its per-pass lines and its report, the number of ceiling stations, the number above ceiling and the excess sum of each build.

#### Scenario: Loop with ceilings
- **WHEN** the loop runs on a config with the entry
- **THEN** each pass line and the report table show the count above ceiling and the excess

### Requirement: The ceilings can cover every node
The `countFit.gatePriorTotals` entry SHALL accept an optional `scope`, `gates` or `allNodes`. Absent or `gates`, the build SHALL behave as before. With `allNodes`, the count fit SHALL add a one-sided ceiling station, anchored on the static fit as for gates, for every node direction with trips in the period, gate or not, that no station of kind `gate` in the fit counts.

#### Scenario: Scope absent
- **WHEN** the entry has no `scope`
- **THEN** only gate directions get ceiling stations and the flows equal those of a build with `scope` set to `gates`

#### Scenario: Scope allNodes
- **WHEN** the entry has `scope` `allNodes`, the period takes simulated membership and a non-gate node is the origin of car flows
- **THEN** that node's origin direction has a ceiling at its static-fit total and its final total is at most 0.1% above it

#### Scenario: Through demand cannot become local demand
- **WHEN** simulated pairs at a counted station would raise the flows of a non-gate origin above its static-fit total
- **THEN** the final total of that origin does not exceed the static-fit total, where with `scope` `gates` it can

#### Scenario: Zero total
- **WHEN** a node direction has a static-fit total of 0
- **THEN** it has no ceiling station

#### Scenario: Unknown scope
- **WHEN** the entry has a `scope` other than `gates` or `allNodes`
- **THEN** the build stops with an error naming the entry

### Requirement: The fit report splits the ceilings by kind and shows where trip ends go
With the entry present, the fit report SHALL state per period the ceiling stations of gates and of non-gate nodes separately (stations, number above ceiling, excess, volume removed by the projection), and the car trip ends at non-gate nodes inside and outside the study area, as origins and as destinations, in the static fit and in the final fit. The existing per-period ceiling line SHALL keep its format.

#### Scenario: Report lines
- **WHEN** a build runs with the entry present and simulated membership
- **THEN** the report has, per period, a line "Ceiling stations by kind" with the gate and non-gate counts and a line "Non-gate node trip ends" with the four static-to-final pairs

### Requirement: The loop reports offered demand against the static fit and warns when it falls far below
The membership loop SHALL read the kind, flow-type and trip-end lines of the report and print them with each build, together with the offered car demand of the build as a percentage of the static fit's. After a final build, if the offered car demand of any view and period is more than 10% below the static fit's, it SHALL print a warning that tells the runner to stop and report. The 10% threshold is an assumption written before any run. The loop SHALL NOT stop on it.

#### Scenario: Final build far below the static fit
- **WHEN** the final build of a view offers 11% less car demand than its static fit in a period
- **THEN** the loop prints a warning naming the view, period and shortfall, and finishes

#### Scenario: Round 49 report
- **WHEN** a fit report has only the round 49 ceiling line
- **THEN** the loop reads it as before and prints no kind or trip-end lines

### Requirement: The simulated-membership entry has sub-switches for through targets and shares
The `countFit.throughTargets.simulatedMembership` entry SHALL accept two optional booleans, `throughTargets` and `shares`. With both absent or false, the build SHALL behave as in calibration rounds 48 to 50, even when the membership file carries block pairs. A value that is not a boolean SHALL stop the build with an error naming the key.

#### Scenario: Sub-switches absent
- **WHEN** the entry has neither `throughTargets` nor `shares`, and the membership file carries block pairs
- **THEN** the through targets and the shares use the static routes and the flows equal those of a build without block pairs

#### Scenario: Not a boolean
- **WHEN** `shares` is a string
- **THEN** the build stops with an error naming `simulatedMembership.shares`

### Requirement: Through targets take simulated membership
With `throughTargets` true, a through-car target whose block has simulated through trips in the membership file SHALL take each pair's membership from them: the pair's simulated share of trips on the block, with the static share as a prior worth `priorTrips` trips. A target without such trips SHALL keep static routes.

#### Scenario: Through hits present
- **WHEN** `throughTargets` is true and the file has through hits for a target's block
- **THEN** the target's figure is computed on the simulated membership and the fit report marks it as simulated

#### Scenario: Through hits ignored
- **WHEN** `throughTargets` is false and the file has through hits
- **THEN** the target keeps static routes

### Requirement: A select-link share takes its denominator from simulated block trips
With `shares` true, the denominator membership of a pair on a select-link share SHALL be the pair's simulated share of the trips that hit the block, with its static fraction as a prior worth `priorTrips` trips. A pair with simulated trips on the block SHALL enter the constraint even when the static routes miss the block.

#### Scenario: Few simulated trips
- **WHEN** a pair has no simulated trip on the block among a handful of offered trips
- **THEN** its membership stays near its static fraction, by the prior

#### Scenario: Pair the static routes miss
- **WHEN** a pair has simulated trips on the block and no static route that uses it
- **THEN** the pair is a member of the constraint with its simulated share

### Requirement: A select-link share's numerator keeps the pairs with a freeway end
The numerator membership SHALL equal the denominator membership for a pair whose origin (share "from") or destination (share "to") is a freeway node, and 0 for every other pair. A node is a freeway node when a motorway-class link touches it.

#### Scenario: Freeway-end rule
- **WHEN** a block's pairs are pooled from simulated runs and the share is "from the freeway"
- **THEN** only pairs whose origin is a freeway node carry a numerator, equal to their denominator membership

### Requirement: Some shares stay on static routes
Ramp via-street shares SHALL keep static routes. A select-link share whose block has no simulated trip SHALL keep static routes and be named in the fit report.

#### Scenario: Block without a simulated hit
- **WHEN** the file has no trip for a share's block
- **THEN** the share uses the static routes and the report lists it as static

### Requirement: The report shows each share and through figure on both memberships
When any select-link share takes simulated membership, the fit report SHALL give for every share of every period one line with the observed target, the offered and final values on the membership the fit used and on the static routes, and whether the share was simulated or static. For each through target with simulated membership it SHALL give the same in cars per hour. It SHALL note per period how many share constraints took simulated membership and over how many runs.

#### Scenario: Report lines
- **WHEN** a build runs with `shares` true and a membership file with block pairs
- **THEN** the report has a line "Share <period> <label>: simulated; target ..." for each select-link share and a note "select-link shares take simulated membership (N runs; K of M share constraints; ...)"

#### Scenario: Round 50 report
- **WHEN** a fit report has none of these lines
- **THEN** the loop reads it as before and prints no share or through lines

### Requirement: The membership loop pools the block export twice
When `throughTargets` or `shares` is true, the loop SHALL pool the `blocks` of every iteration's seed runs with the same equal weight as the stations. It SHALL write the through pool, with trips that have an end in the study area left out, to the top level of each period of the membership file, and the share pool, with every trip, under `blocks`.

#### Scenario: Both pools
- **WHEN** the switches are on and a block has trips between an in-study node and an outside node
- **THEN** the top-level hits leave the pair out and the `blocks` hits keep it

#### Scenario: Switches off
- **WHEN** neither switch is on
- **THEN** the file has the empty top level of rounds 48 to 50 and no `blocks` entry, and the loop prints no share or through lines

### Requirement: The loop lists blocks without trips and keeps the training view clean
A block with no counted trip SHALL not be written to the file and SHALL be listed per pass. For the training view, pairs SHALL come only from runs of the training demand and the file SHALL name no withheld station.

#### Scenario: Block without a counted trip
- **WHEN** a select-link block has no trip in any pooled run
- **THEN** its hits are absent from the file and the pass report lists it

### Requirement: The loop stops when the shares fall back to static routes
With `shares` true and a membership file whose period has simulated block trips, the loop SHALL fail when the next build's fit report lacks the note that its shares took simulated membership, or names a different number of runs than the file.

#### Scenario: Silent fall back
- **WHEN** the file has simulated block trips and the build's report has no shares note
- **THEN** the loop stops with an error naming the period

### Requirement: The simulated-membership entry has a sub-switch that weighs whole-street route counts by the blocks they span
The `countFit.throughTargets.simulatedMembership` entry SHALL accept an optional boolean `routeWeightPerBlock`. Absent or false, the build SHALL behave as in calibration round 51. A value that is not a boolean SHALL stop the build with an error naming the key.

#### Scenario: Sub-switch absent
- **WHEN** the entry has no `routeWeightPerBlock`
- **THEN** every route station keeps its own weight and the fit report has no route weight lines

#### Scenario: Not a boolean
- **WHEN** `routeWeightPerBlock` is a string
- **THEN** the build stops with an error naming `simulatedMembership.routeWeightPerBlock`

### Requirement: A route station with simulated membership weighs the blocks it spans
With `routeWeightPerBlock` true, a whole-street route station (a volunteer-count route station) that takes simulated membership in a period SHALL have, in that period's fit, its own weight times the number of block stations of the same count on the route's links that are in the fit with a target in that period and view. The multiplier is an ASSUMPTION and SHALL be labeled as one.

#### Scenario: Simulated membership
- **WHEN** a route station takes simulated membership and two block stations on its links are fitted with a target in the period
- **THEN** its weight in the fit is twice its own weight

#### Scenario: Static membership
- **WHEN** the route station has no simulated pair in the period
- **THEN** its weight is its own weight

#### Scenario: Blocks that do not count
- **WHEN** a block on the route is held out, or has no target in the period, or is absent from the view
- **THEN** it is not counted, and a route that spans no fitted block keeps its own weight

#### Scenario: The anchor fit
- **WHEN** the static fit that anchors the ceilings runs
- **THEN** no route station is reweighted, so the anchor equals that of a build without the sub-switch

### Requirement: The report gives the weight of every route station
With `routeWeightPerBlock` true, the fit report SHALL give, for every route station with a target in a period, one line `Route weight <period> <station id>: simulated|static; base B; blocks N; weight W; <label>.` and a note per period naming the weights.

#### Scenario: Report lines
- **WHEN** a build runs with the sub-switch and a membership file with route pairs
- **THEN** the report has a "Route weight" line per route station and period, and the loop prints and records them and stops if the report has none

### Requirement: The ceiling scope outsideStudyArea leaves non-gate nodes inside the study area free
The `scope` of `countFit.gatePriorTotals` SHALL accept `outsideStudyArea`. With it, the ceilings (soft, anchored on the static fit, with the hard projection) SHALL apply to gate directions and to non-gate node directions outside the study area, and SHALL NOT apply to non-gate nodes inside it (the network's `inStudyArea` flag). Any value other than `gates`, `allNodes` or `outsideStudyArea` SHALL stop the build with an error.

#### Scenario: Inside node free
- **WHEN** the scope is `outsideStudyArea` and a non-gate node inside the study area is the origin of a flow
- **THEN** that node has no ceiling station and the projection leaves its total alone

#### Scenario: Gates and outside nodes capped
- **WHEN** the scope is `outsideStudyArea`
- **THEN** every gate direction and every non-gate node direction outside the study area that no gate station holds has its ceiling

#### Scenario: Report
- **WHEN** a build runs with the scope
- **THEN** the report states that nodes inside the study area have no ceiling and counts, per period, the inside non-gate nodes whose origin or destination total grew over the static fit

#### Scenario: Loop guard
- **WHEN** the loop's build offers more than 3% above the static fit
- **THEN** the loop stops before its seed runs, as for the other scopes

### Requirement: The demand build stops on stale simulated membership
When the demand config has a `countFit.throughTargets.simulatedMembership` entry and the membership file it names for the build's view exists, the build SHALL use the file only if its network and all of its evidence fields (view, network, split, config, count file, stations, targets, simulator fingerprint, station count version, and for the training view the digest of the stations it withholds) equal the build's. Otherwise the build SHALL exit with a non-zero status and a message that names each differing field and says to rerun the membership loop or move the file away. A missing file SHALL still build on static route shares, which the loop's first pass relies on.

#### Scenario: File recorded on another simulator
- **WHEN** the file's `evidence.simulator` differs from the fingerprint of the current simulator
- **THEN** the build exits non-zero and the message names `simulator` with both values

#### Scenario: No file
- **WHEN** the file does not exist
- **THEN** the build uses static route shares and says so in the fit report

#### Scenario: Training file made before derived targets were fitted
- **WHEN** the training membership file has no `evidence.withheld`, or one that differs from the digest of the stations the current rule withholds
- **THEN** the build exits non-zero and the message names `withheld`

### Requirement: A fingerprint change regenerates the published set before it is pushed
After the simulator fingerprint changes, the published study-area set SHALL be regenerated on the new simulator, in the order of `data/README.md`, and compared file by file with the published set before `data:push`. When the model is unchanged, the new set SHALL be published only if every number is identical and the differences are the stamped fingerprint, revision and dates. Any other difference SHALL stop the publish until the project lead has accepted it and the record names it.

#### Scenario: Only stamps differ
- **WHEN** the regenerated files differ from the published ones only in fingerprint, revision and dates
- **THEN** the set is pushed and the record lists how many files were identical and how many differed in stamps

#### Scenario: A figure differs
- **WHEN** any count, per-hour figure, share or option differs
- **THEN** the set is not pushed and the difference is reported

### Requirement: The simulated-membership entry has a sub-switch for the cars that ended along a street
The `countFit.throughTargets.simulatedMembership` entry SHALL accept an optional boolean `endAlong`. Absent or false, the build SHALL behave as in calibration round 52. A value that is not a boolean SHALL stop the build with an error naming the key.

#### Scenario: Sub-switch absent
- **WHEN** the entry has no `endAlong`
- **THEN** no end-along constraint is built, the fit report has no end-along section or notes, and the demand is the round 52 demand

#### Scenario: Not a boolean
- **WHEN** `endAlong` is a string
- **THEN** the build stops with an error naming `simulatedMembership.endAlong`

### Requirement: The sub-switch needs the shares and a weight
With `endAlong` true the build SHALL require `simulatedMembership.shares` true and a `countFit.endAlong.weight` greater than 0, and SHALL stop with an error naming the missing key otherwise. A `countFit.endAlong` entry without the sub-switch SHALL stop the build.

#### Scenario: Weight missing
- **WHEN** `endAlong` is true and `countFit.endAlong.weight` is absent or not positive
- **THEN** the build stops with an error naming `countFit.endAlong.weight`

#### Scenario: Entry without the sub-switch
- **WHEN** `countFit.endAlong` is present and `endAlong` is absent or false
- **THEN** the build stops with an error saying the entry is read only with the sub-switch

### Requirement: A select-link run's cars that ended along it are a fit constraint
With `endAlong` true, each select-link run of the targets file that lists `endAlongVehPerHour` above 0 for the period SHALL add one constraint of the weight `countFit.endAlong.weight`. Its target is the listed figure. Its value is the sum, over car flows whose destination is a node strictly between the run's first and last nodes, of the flow's volume times the share of the flow's trips that used a link of the run. The weight is an ASSUMPTION and SHALL be labeled as one.

#### Scenario: Node rule
- **WHEN** a run's links form the path through nodes 1, 2, 3 and 4
- **THEN** only destinations 2 and 3 count; a destination at node 1, at node 4 or off the run does not

#### Scenario: Period without a figure
- **WHEN** a run lists no figure, or 0, for the period
- **THEN** it has no constraint in that period

### Requirement: The constraint takes its membership from the simulated block pairs
The share of a flow's trips that used a link of the run SHALL be the pair's simulated share of trips on the run from the block pairs of the membership file, with the static route fraction as a prior worth `priorTrips` trips. A run with no simulated trip in the pairs SHALL take the static route fraction and the report SHALL say `static`.

#### Scenario: Simulated membership
- **WHEN** a pair has 60 simulated trips on the run of 200 offered and a static fraction of 1, with a prior of 5 trips
- **THEN** its share is (60 + 5) / (200 + 5)

#### Scenario: No simulated trip on the run
- **WHEN** the block pairs hold no trip on the run
- **THEN** the constraint takes static routes and the report says `static`

### Requirement: The constraint exists only where the period has block pairs
The constraint SHALL exist only in a period whose membership file carries block pairs. A build without a membership file, a period without runs and the static fit that anchors the ceilings SHALL have none.

#### Scenario: No membership file
- **WHEN** the build has no membership file
- **THEN** no end-along constraint is built and the periods equal those of a build without the sub-switch

#### Scenario: Period without block pairs
- **WHEN** the file has no block pairs for a period
- **THEN** that period has no end-along constraint

### Requirement: The training view leaves out the end-along figure of a run with a held block
The cross-validation (training) build SHALL NOT use the end-along figure of a select-link run when any held block station of the frozen split lies on the run's links, the test the through targets use, and SHALL list the run in a note. The shipped build SHALL use every run. The split file and the stations file SHALL NOT change.

#### Scenario: Held block on the run
- **WHEN** the training view builds and a held block's link is a link of the run
- **THEN** the run has no end-along constraint and the build notes `end-along target <run>: its street run holds a held-out block; left out of the training view`

#### Scenario: Shipped view
- **WHEN** the shipped view builds
- **THEN** every run with a figure for the period has its constraint

### Requirement: The fit report states every end-along constraint
With `endAlong` true and a constraint in a period, the fit report SHALL give a section "Trips that ended along the street (round 53, ASSUMPTION)" with one line per constraint: `End along <period> <run>: simulated|static; target T; weight W; offered O (static routes P); after fit A (static routes B); final F (static routes S); N flows; M nodes (<ids>).`

#### Scenario: Report lines
- **WHEN** a build runs with the sub-switch and block pairs
- **THEN** the report has one `End along` line per run and period with a figure

#### Scenario: Sub-switch absent
- **WHEN** the sub-switch is absent
- **THEN** the report has no `End along` line and no end-along note

### Requirement: The end-along figures are taken at the same volumes on both memberships
The figure on the membership used and the figure on the static routes SHALL be taken at the same volumes. The constraint SHALL NOT count among the stations within tolerance that the report totals.

#### Scenario: Both versions
- **WHEN** a constraint took simulated membership
- **THEN** the report gives its offered, after-fit and final figures on that membership and on the static routes, each pair at the same volume

### Requirement: The loop checks and records the end-along lines
The membership loop SHALL parse the `End along` lines of every build, print and record them, and SHALL stop with an error naming the period when a shipped build from pass 1 has no line for a period while the sub-switch is on.

#### Scenario: Build did not apply the sub-switch
- **WHEN** a shipped build from pass 1 has no `End along` line for a period although the sub-switch is on
- **THEN** the loop stops with an error naming the period

#### Scenario: Static run
- **WHEN** a line says `static`
- **THEN** the loop logs a warning naming the run

### Requirement: A second switch seeds the pairs that end along a street
`countFit.endAlong` SHALL accept an optional boolean `seedPairs`; a non-boolean SHALL stop the build with an error naming the key. Absent or false, the build SHALL be the end-along build without seeding. With it true, a shipped build SHALL seed each period that has block pairs before the fit.

#### Scenario: Switch absent
- **WHEN** `seedPairs` is absent
- **THEN** the seed table and the demand are those of the end-along build without seeding

### Requirement: Seeding adds the missing end-along pairs
For each end-along run whose static-route end-along flow in the seed table is below its target, seeding SHALL add pairs from origins to the run's interior nodes until the run starts at its target. The proportions are ASSUMPTIONS; the targets are DATA.

#### Scenario: Shortfall
- **WHEN** a run's seed end-along flow is 40 and its target 70
- **THEN** after seeding its static-route end-along flow is 70, unless the cap binds, and the report gives the capped volume

#### Scenario: Target already met
- **WHEN** the seed end-along flow is at or above the target
- **THEN** the run adds nothing and the table is unchanged

### Requirement: Seeding chooses origins and destinations by fixed proportions
Origins SHALL be weighted by their flow on the run's first block (the pair's membership on the run, limited by its static first-block share) and destinations by their existing volume. A pair whose static routes enter by the first block less than half of the time SHALL be dropped and the weights renormalized.

#### Scenario: Pair by another street
- **WHEN** a candidate pair's static routes use the run's first block in under half of the draws
- **THEN** the pair is dropped

### Requirement: Seeding keeps every node's destination total
The added volume SHALL be taken from the other inbound pairs of the same node, pro rata and at most 80% of them (ASSUMPTION), so each node's destination total is unchanged. Where the node has less to give, the addition SHALL be capped and the report SHALL give the capped volume.

#### Scenario: Conservation
- **WHEN** seeding adds pairs ending at a node
- **THEN** the node's destination total before and after seeding is equal

#### Scenario: Cap
- **WHEN** the volume to add at a node exceeds 80% of its other inbound volume
- **THEN** the addition is cut to 80% and the difference is reported as capped

### Requirement: Seeded pairs keep static membership until a simulated run contains them
A pair that seeding added and that no simulated run of the pooled file contains SHALL take the static route share in every membership of the fit. The training view SHALL NOT seed.

#### Scenario: New pair
- **WHEN** a seeded pair is absent from the pooled trips
- **THEN** its membership on the run is its static share, not a simulated zero

#### Scenario: Training view
- **WHEN** the training view builds
- **THEN** no run is seeded and its periods equal those of the build without the end-along switches

### Requirement: The report and the loop state what seeding did
With `seedPairs` true the fit report SHALL give a section "End-along seeding" with, per period and run, the target, the seed flow before, the added and capped volume, the flow after, the fit's offered and final figures, and the destination totals of the interior nodes before and after, in lines `End along seed <period> <run>: ...`. The loop SHALL stop with an error naming the period when a shipped build from pass 1 has no such line.

#### Scenario: Missing seed line
- **WHEN** a shipped build from pass 1 has no `End along seed` line for a period although `seedPairs` is on
- **THEN** the loop stops with an error naming the period

### Requirement: The published model leaves both end-along switches off
The committed demand config SHALL NOT contain `simulatedMembership.endAlong`, `countFit.endAlong` or `countFit.endAlong.seedPairs`. The end-along target and the seeding exist in the code as switches that are off in the published model, which stays the calibration round 52 model (config hash 2405ff02c92b2837). A candidate that turns them on lives outside the committed config.

#### Scenario: Committed config
- **WHEN** the demand is built from the committed config with the published membership files
- **THEN** the shipped demand is 2d16d8f8eb0950ca, the cross-validation demand is 1c3b1666f24156f1, and the fit report has no end-along section

### Requirement: Through cars on a street run are fit targets
With `countFit.throughTargets.enabled` true, each select-link block marked `fitThrough` that lists a positive `observedCorridorThroughVehPerHour` for a period SHALL be a fit target in that period, with the weight `countFit.throughTargets.weight`: cars an hour with neither trip end in the study area that use any link of the run, each counted once. Pinned assumed-movement flows SHALL stay pinned and count toward it. A block with no positive figure SHALL have no target, and the build SHALL say so.

#### Scenario: Target from the measured figure
- **WHEN** a block is marked `fitThrough` and lists 60 cars an hour for the PM peak
- **THEN** the PM target is 60 cars an hour on every link of the street run

#### Scenario: No measured figure
- **WHEN** a block marked `fitThrough` lists no positive figure for a period
- **THEN** it has no target in that period and the fit report notes it

### Requirement: Through targets follow the training-view rule
In the training view a through target whose street run holds a held-out block SHALL be left out. With `enabled` set to `report`, the figures SHALL be reported and the fit SHALL be the one built without them.

#### Scenario: Report only
- **WHEN** `enabled` is `report`
- **THEN** the built demand equals the demand built without through targets, and the fit report lists the through figures

#### Scenario: Held-out block on the run
- **WHEN** the training view builds and a held-out block lies on a through target's street run
- **THEN** the target is left out and the build notes it

### Requirement: Derived targets are fitted in both views
A split group whose source observations are daily totals (a Caltrans record or a published ramp ADT row) SHALL be fitted, whatever the frozen draw says. The manifest SHALL keep the draw it was frozen with, and the build, the membership loop, `calibrate` and the assessment SHALL apply the rule on top of it. The stations file SHALL keep recording the draw as `held`. A derived target that the training build fits to a different figure than the shipped build (the remainder of a ramp ADT row that the shipped build shares with a counted leg) is view-specific: the training build SHALL write its own station targets beside the cross-validation demand, and the assessment SHALL compare each demand with the target of its own view and print both targets when they differ.

#### Scenario: Only derived stations change side
- **WHEN** the rule is applied to the committed Rockridge split
- **THEN** 13 stations in 7 groups (6 Caltrans AADT link stations, 2 AADT gate stations and 5 ramps) are fitted that the draw held out, and no other station changes side

#### Scenario: The shipped side is untouched
- **WHEN** the shipped demand is built with the committed split, stations file, config and shipped membership file
- **THEN** the demand, the stations file and the shipped membership file are the ones published before the rule

#### Scenario: A ramp remainder differs between the views
- **WHEN** the shipped target of `ramp on 280` is 190 and the training build fits it to 869
- **THEN** the cross-validation GEH is computed against 869 and the report prints both targets

### Requirement: The build stops when the split and the source kinds disagree
The build SHALL stop and name the group when a split group has stations with a derived-target source and stations without one, or when a station with a derived-target source is in a group of other observations. A derived-target station that is in no group is fitted and is not a problem.

#### Scenario: A mixed group
- **WHEN** a split group holds both a station with a derived-target source and one without
- **THEN** the build exits non-zero and names the group

#### Scenario: An ADT ramp the training view keeps
- **WHEN** the training view withholds a ramp's counted leg and so keeps the ramp's ADT station, which the shipped view replaced
- **THEN** the station is fitted and the build does not stop

### Requirement: The training view records what it withholds
The training demand's `build` SHALL carry `withheld`, a digest of the station ids the training view leaves out, and its membership file's evidence SHALL carry the same digest. The shipped demand's `build` and membership evidence SHALL NOT change. The assessment SHALL refuse a cross-validation demand whose `withheld` is not the digest of the current rule.

#### Scenario: A cross-validation demand from before the rule
- **WHEN** the cross-validation demand has no `build.withheld`
- **THEN** the assessment exits with code 3 and says to rebuild the demand

### Requirement: The cap on loop passes is an option and the default is three
The membership loop SHALL take the largest number of passes as an option (`--iterations`). Without it the loop SHALL run at most three passes, as in calibration rounds 48 to 53. A larger cap SHALL NOT change the builds, the seed runs, the pooling or the stop rule of the passes before it: the first three passes of a run with a larger cap SHALL be those of a run with the default, and the build after pass 2 SHALL be the final build of the default run.

#### Scenario: Default
- **WHEN** the loop runs without `--iterations`
- **THEN** it runs at most three passes and its dry-run plan lists the steps of rounds 48 to 53

#### Scenario: A larger cap
- **WHEN** the loop runs with `--iterations 8` and the stop rule has not held
- **THEN** passes 0 to 2 build the same demands as with the default, and the build of pass 3 uses the pool of passes 0 to 2

### Requirement: The loop says which lines block its stop rule
After each pass from the second on, the loop SHALL log the views and periods whose flow or membership change exceeds the stop limit, with their ratios. When it ends at its cap with the rule unmet, it SHALL say so, name the lines of the last pass that blocked it, and record that in its report. The stop limit and the rule SHALL NOT change.

#### Scenario: One line above the limit
- **WHEN** every view and period is at or below the limit except the training view in one period
- **THEN** the loop runs another pass and logs that line

#### Scenario: Cap reached
- **WHEN** the cap is reached with the rule unmet
- **THEN** the report says the rule was not met by the cap and lists the blocking lines

### Requirement: Per-pass diagnostics are report only
The loop SHALL write a diagnostics report after each pass. The diagnostics SHALL NOT enter station selection, the pooled files, any build or the stop rule, and a failure to compute them SHALL NOT stop the loop.

#### Scenario: Diagnostics fail
- **WHEN** a diagnostic cannot be computed
- **THEN** the loop logs a warning and carries on

#### Scenario: No effect on the pool
- **WHEN** the loop runs with and without a watch file
- **THEN** the pooled membership files and the demands are byte-identical

### Requirement: The diagnostics report convergence and the judged stations
The diagnostics SHALL give, per pass, view and period, the flow and membership change over the seed standard error, the offered car demand and its share of the static fit, and the recent judged stations within GEH 5 on the pass's own seeds: fitted in the shipped view, held out in the training view. Judged stations SHALL be link stations with an hourly count of a recent year that is neither a daily total nor a scaled copy of another period.

#### Scenario: Held-out side
- **WHEN** the diagnostics count stations in the training view
- **THEN** only the effective held-out stations are counted, on the simulated flow of that view

### Requirement: A watch file names stations to follow
The loop SHALL accept an optional watch file naming stations by id and period. For each, per pass, the diagnostics SHALL list the counted value, the shipped fit's final value and the simulated seed mean on the shipped and the training demand. The code SHALL name no street, and a station missing from the stations file SHALL be left out.

#### Scenario: Missing station
- **WHEN** the watch file names a station that is not in the stations file
- **THEN** it is left out of the table and the loop carries on

### Requirement: The loop keeps a copy of each pass's pooled files
After each pass the loop SHALL copy the pooled membership file of each view into the loop folder under the pass number, so that the pool of any pass can be compared with a published file.

#### Scenario: Pool after pass 2
- **WHEN** the loop has finished pass 2
- **THEN** the loop folder holds the pooled file of each view for passes 0, 1 and 2, and the last equals the file the final build reads when the loop stops after pass 2

### Requirement: Census blocks outside the model extent are left out
When the area config states a model extent, the demand build SHALL load only census blocks whose centroid lies in the extent polygon (or, for an extent without a polygon, within the local spread radius of a node of the network). Trips of blocks outside the extent SHALL reach the model only through its gates, at the volumes the gates take from counts or class defaults.

#### Scenario: Block beyond a gate
- **WHEN** a census block lies 300 m outside the extent polygon of a sub-area model
- **THEN** it loads no node, and the gate volume on the street that leads to it is set as for any other gate

#### Scenario: Area without an extent
- **WHEN** the area config has no `extent`
- **THEN** the blocks loaded are the same as before this requirement and the demand file is unchanged

### Requirement: A sub-area model can take its trip table from a parent model
When an area's extent names a parent area, `tools/cordon-prior.ts` SHALL assign the parent's car flows on the parent's own fit settings and cut every route where it crosses the extent, one trip table per period, and the demand build SHALL use that table in place of its own gate and local trips before the count fit.

#### Scenario: Gate provenance
- **WHEN** the build uses a cordon prior
- **THEN** a gate no parent route crosses keeps its class-default trips, a gate is scaled to its count only when the count was taken within `cordonPrior.ownCountM` of it, and the build reports per gate whether its trips come from a count, the parent or a class default

#### Scenario: Route across the extent
- **WHEN** a parent flow's route enters the extent on one street and leaves it on another
- **THEN** the prior holds a trip between the two gates on those streets with the route's share of the flow

#### Scenario: Route that starts inside
- **WHEN** a parent flow starts at a node inside the extent and leaves it
- **THEN** the prior holds a trip from the nearest child node to the exit gate

### Requirement: Cut-through corridors are area data
The area config MAY define `cutThroughCorridors`: ordered corridors, each with an id, a name, street names and a direction mode, plus a remainder name, a nearest-block distance, a second-corridor share and optional bounding streets for the west and east sides. A street SHALL be in at most one corridor and exist in the study area. The tools SHALL name no street in code.

#### Scenario: Assignment rule
- **WHEN** a through car uses side streets of several corridors
- **THEN** it is counted once, in the corridor where it drives the most side-street distance, and an unnamed side street takes the corridor of the nearest named block within the distance, both labeled assumptions

#### Scenario: Malformed settings
- **WHEN** a street is in two corridors, a corridor names a street that is not in the study area, or an id is repeated or reserved
- **THEN** the tool stops and names the corridor and the street

#### Scenario: Another area
- **WHEN** a study area defines other corridors or none
- **THEN** the tab and the text page show those corridors, or no corridor table, without a code change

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

### Requirement: A link two counts share is one station when the source gives it one volume
When two leg stations of one source sit on the same links and carry the same target in every period, the build SHALL keep the first and drop the second, with a note in the fit report. Stations with different volumes SHALL both stay.

#### Scenario: Balanced corridor figure
- **WHEN** a figure shows the same northbound volume leaving one intersection and entering the next on the one link between them
- **THEN** the fit has one station on that link, and the split cannot hold one copy while the fit uses the other

#### Scenario: Two counting days
- **WHEN** two counts of one link from the same report differ
- **THEN** both stations stay

### Requirement: Model-estimated turning movements stay out of the fit
Turning movements that a source estimates from location data or a model, not from a count, SHALL NOT enter the fit as count stations. They SHALL be kept in a separate file that labels them as estimates and names their source.

#### Scenario: Estimates in a traffic memo
- **WHEN** a memo gives turning movements from a location-data vendor because manual counts were not taken
- **THEN** the values go in the estimates file and no demand build reads them

### Requirement: A count source can be held out of the fit
A source record in the intersection count file MAY set `fit` to false. The build SHALL then make no station from any intersection of that source, in either view, and the fit report SHALL name each intersection left out. A source without the field SHALL be fitted as before.

#### Scenario: Counts kept after a failed round
- **WHEN** a round that fitted a new source is not adopted and the source record is marked `"fit": false`
- **THEN** the stations file is the one the adopted round was built from, and the fit report lists the source's intersections as held out of the fit

### Requirement: A cul-de-sac takes the trip ends of the land along it
When `local.deadEndFrontage` is set, the closed end of a residential cul-de-sac that no same-side census block centroid reaches within `local.spreadRadiusM` SHALL also take, in equal parts with the block's other nodes, every block whose centroid lies within that distance of its street. Other nodes SHALL be assigned as before, and the fit report SHALL name each closed end that takes blocks.

#### Scenario: Long cul-de-sac off an arterial
- **WHEN** a block's centroid is 160 m from a cul-de-sac's closed end, 140 m from its junction and 100 m from the street between them
- **THEN** the block loads both the junction and the closed end, half each when no other node is within the radius

#### Scenario: Switch absent
- **WHEN** `local.deadEndFrontage` is not set
- **THEN** the closed end takes trip ends only by the node-distance rule

### Requirement: The config can leave a counted movement out of the fit
`volunteerCount.excludedMovements` SHALL list movements whose reading is not used, each with the junction, period, entry, exit and a reason. An excluded reading SHALL make no station and no target. The count file SHALL keep the figure as read, and the fit report SHALL print the figure and the reason.

#### Scenario: Doubtful digits
- **WHEN** a movement is listed with the reason that the exits add up to more than the block carries
- **THEN** it has no station and the fit report names it, its figure and the reason

#### Scenario: Excluded entry that matches nothing
- **WHEN** an entry of `excludedMovements` matches no movement of the count file
- **THEN** the build stops and names the entry

#### Scenario: Low-confidence entry that matches nothing
- **WHEN** an entry of `lowConfidenceMovements` matches no movement of the count file
- **THEN** the fit report names the entry and says that the reading keeps its full weight
