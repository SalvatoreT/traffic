## MODIFIED Requirements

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

### Requirement: Interior blocks are held out in a fixed pattern
Every `holdoutEvery`-th counted block along each street and direction, ordered along the street, SHALL be validation-only (not the last block of a run and never a block with an uncertain reading). Movement and route counts that touch a held-out block SHALL be left out of the cross-validation fit; on a street with three or more counted blocks the pattern withholds every whole-street route of that street. The report SHALL give GEH and size-band shares for interior blocks and for the other stations separately, fitted and held out.

#### Scenario: Out-of-sample interior blocks
- **WHEN** the cross-validation fit runs without the held-out blocks
- **THEN** the held-out interior blocks are scored on that fit, apart from the arterial, ramp and gate stations

### Requirement: Assumed movement flows are held in the fit and labeled
The count fit SHALL hold the volume of every flow that carries `via`, so the other flows are fitted to the counts less the assumed ones. The configuration, the fit report, the demand provenance and the calibration record SHALL label the flows an ASSUMPTION and give the through and local volumes and the largest origins and destinations. A movement SHALL declare in `sharesFrom` the whole-street route counts its intent shares derive from. In the training view the movement SHALL be kept whenever its own turn count is not withheld, with the first link of its whole street resolved from the topology. When a declared source is withheld, one neutral intent (share 1 over the union of the intents' groups, split by seed volume, ASSUMPTION) SHALL replace its intents, so no share derived from a withheld count is used.

#### Scenario: Fit report
- **WHEN** the demand is built with an assumed movement
- **THEN** the fit report lists the counted volume, the candidates, the assumed flows, the through and local veh/h and the detour of the pairs used

#### Scenario: Withheld route count in training
- **WHEN** the training view withholds the whole-street route count a movement declares in `sharesFrom`
- **THEN** the movement stays, its intents are one neutral intent, and changing the configured shares does not change the training flows
