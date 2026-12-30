## ADDED Requirements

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
