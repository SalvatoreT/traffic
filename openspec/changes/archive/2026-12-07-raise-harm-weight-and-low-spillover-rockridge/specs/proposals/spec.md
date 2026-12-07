## MODIFIED Requirements

### Requirement: Search for low-harm packages
The project SHALL provide a search that evaluates sets of interventions in the simulation and returns packages that reduce cut-through traffic on streets inside the study area, measured as through cars per hour, while limiting the largest increase in all traffic (through cars and local trips together) on any single inside street block past an assumed noise band. By default, the search score SHALL subtract `0.5` percentage points of cut-through reduction per vehicle per hour of that largest all-traffic increase past its noise band (`harm_weight = 0.5`, ASSUMPTION), configurable via `--harm-weight`, and recorded in the proposals file's effective run settings. The proposals file SHALL report each package's cut-through as baseline and scenario cars per hour and the percent change, SHALL report the side-street block with the largest raw increase in through cars per hour, averaged over the same periods and seeds, and for each period the block with the largest raw all-traffic increase with its through-car part, and SHALL report the block behind the search's ranking penalty separately from those. The file SHALL be versioned so that readers can tell files that report a distance, files that report one all-traffic worst block, files that report both measures, and files that also record provenance, paired intervals and the raw maximum.

#### Scenario: Running the search
- **WHEN** a contributor runs the search for an area
- **THEN** it writes a proposals file whose packages were each rechecked over the full hour, every searched period and several seeds, with cut-through in cars per hour

#### Scenario: Default spillover penalty weight
- **WHEN** the search runs without an explicit `--harm-weight` flag
- **THEN** it ranks packages using `harm_weight = 0.5` (0.5 percentage points of cut-through reduction per vehicle per hour of ranking penalty past the noise band) and records `0.5` in `computed.settings.harmWeight`

#### Scenario: A package that moves traffic next door
- **WHEN** a candidate package removes cut-through from one block by adding a large amount of all traffic to another inside block
- **THEN** its ranking penalty reflects that worst block and it ranks below packages with the same reduction and less penalty

#### Scenario: A package that only shortens through trips
- **WHEN** a package changes how far through cars drive on local streets but not how many of them use those streets
- **THEN** its reduction is zero

#### Scenario: Through cars on a block
- **WHEN** a package is rechecked
- **THEN** each block's through-car flow comes from the simulator's per-link cut-through counters over the same window as its all-car flow, and is never larger than its all-car flow

#### Scenario: No block gains through traffic
- **WHEN** no block's average through-car change is an increase
- **THEN** the file still names the block with the largest raw change and its value, and the readers say only that no block gains on average

#### Scenario: Per-period all traffic
- **WHEN** a package is published
- **THEN** each searched period reports the block with the largest raw all-traffic increase with its before and after cars per hour and how much of the change is through cars, and separately the block behind the ranking penalty and the penalty after its band

### Requirement: Consistent chosen options
The options chosen SHALL be listed by through cars removed an hour, largest first, as published to one decimal. Ties SHALL go to the option with fewer changes, then to the smaller largest all-car rise on any block in any period. The order SHALL follow the figures the file publishes, which are the confirmation runs when there are any. A larger package SHALL be dropped for a smaller listed package that cuts through cars at least as much only when the smaller package does not have a clearly higher ranking penalty (more than `NOISE_FLOOR_VEH_H` higher), and in the least-detour pool only when the smaller package also does not have a longer resident detour.

#### Scenario: More changes, less effect
- **WHEN** a finalist has more interventions than another finalist, cuts through cars less, and does not lower the ranking penalty by more than `NOISE_FLOOR_VEH_H`
- **THEN** it is not listed, and its note says a smaller finalist cuts through cars at least as much

#### Scenario: More changes, less effect, clearly less spillover
- **WHEN** a finalist has more interventions than another finalist and cuts through cars less, but lowers the ranking penalty by more than `NOISE_FLOOR_VEH_H`
- **THEN** it is kept in the pool so it can compete for the score-ranked objectives

#### Scenario: Order
- **WHEN** options remove 30, 20, 30 and 50 through cars an hour, the first with three changes and the third with two
- **THEN** they are listed 50, 30 (two changes), 30 (three changes), 20, and numbered in that order

#### Scenario: Confirmation reorders
- **WHEN** the confirmation runs rank two options differently from the runs that chose them
- **THEN** the file lists them in the confirmation order
