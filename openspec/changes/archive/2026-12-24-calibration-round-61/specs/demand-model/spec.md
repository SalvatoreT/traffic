## ADDED Requirements

### Requirement: A car that goes straight onto a street of another name is a counted movement
The volunteer-count reader SHALL map a movement whose exit is written as a street with a compass direction in parentheses ("X Street (straight, southeast)") the same way as one written "X Street toward southeast". When the entry and exit streets differ, the movement SHALL become a count station under the same minimum volume as a turn.

#### Scenario: Straight across an arterial onto another street
- **WHEN** the count has 59 cars from one street "to Forest Street (straight, southeast)"
- **THEN** the build has a movement station of 59 veh/h from the first street's link to the second street's link

### Requirement: The config can leave a counted movement out of the fit
`volunteerCount.excludedMovements` SHALL list movements whose reading is not used, each with the junction, period, entry, exit and a reason. An excluded reading SHALL make no station and no target. The count file SHALL keep the figure as read, and the fit report SHALL print the figure and the reason.

#### Scenario: Doubtful digits
- **WHEN** a movement is listed with the reason that the exits add up to more than the block carries
- **THEN** it has no station and the fit report names it, its figure and the reason

#### Scenario: Entry that matches nothing
- **WHEN** an entry of `excludedMovements` or `lowConfidenceMovements` matches no movement of the count file
- **THEN** the build stops and names the entry

### Requirement: The config can leave ramp via-street shares out of the fit
`countFit.shares.excludeRampVia` SHALL list streets whose ramp via-street shares do not constrain the fit, each with a reason. The exclusion SHALL cover both ramp directions and the implied volume derived from the share. The targets file and the calibration report SHALL keep the shares. The fit report SHALL print each exclusion and its reason.

#### Scenario: Share that contradicts the counts
- **WHEN** a street's ramp share is listed
- **THEN** the fit has no ramp share constraint via that street and keeps its select-link share

#### Scenario: Name that matches nothing
- **WHEN** a listed street has no ramp share in the targets file
- **THEN** the build stops and names the street
