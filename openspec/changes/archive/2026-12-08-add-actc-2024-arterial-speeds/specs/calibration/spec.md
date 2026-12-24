## MODIFIED Requirements

### Requirement: Observed arterial travel times in the assessment
A travel-time file of the area (`data/calibration/<area>.travel-times.json`, read only by the assessment) MAY list arterial segments by street and the two cross streets, with their published length and observed peak-period speeds by year; a segment MAY list any number of years. For each listed segment the assessment SHALL report the free-flow time, the simulated time (free-flow time plus the mean delay per vehicle on each link, seed mean with its interval, scaled to the published length), the observed speeds and whether the simulated time lies inside the range of the observed years. Neither the demand build nor the membership loop SHALL read the travel-time file.

#### Scenario: Telegraph Avenue
- **WHEN** the travel-time file lists Telegraph Avenue from 51st Street to Russell Street with six observed PM speeds
- **THEN** the PM section of the assessment has a row with the simulated seconds and speed, the six observed speeds and yes or no for the range

#### Scenario: Segment with two observed years
- **WHEN** the travel-time file lists Ashby Avenue from Telegraph Avenue to College Avenue with PM speeds for 2022 and 2024 only
- **THEN** the row's observed range runs between the times of those two speeds

#### Scenario: Editing travel times leaves the fit evidence valid
- **WHEN** a speed is added to the travel-time file
- **THEN** the membership evidence and the run manifests still match and the demand builds without a new membership loop
