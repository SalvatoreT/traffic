## ADDED Requirements

### Requirement: Freeway detector volumes from PeMS files
The pipeline SHALL convert PeMS station metadata and station-hour files from the area's raw data folder into per-station hourly volumes for each demand period. It SHALL keep stations inside the padded model bbox on the configured routes and lane types, days on the configured weekdays that are not US federal holidays or configured exclusions, and station-hours with at least the configured observed share. A period's value SHALL be the mean hourly flow over its configured hours.

#### Scenario: Ramp detector in the model area
- **WHEN** a District 4 on-ramp station on SR 24 inside the model bbox has 40 Tuesday-to-Thursday PM hours with at least 70% observed across 20 days
- **THEN** its PM value is the mean of those hours with 20 kept days

#### Scenario: Holiday and poorly observed hours
- **WHEN** a month contains a federal holiday on a Wednesday and a station-hour with 40% observed
- **THEN** both are dropped and counted under their reasons

#### Scenario: Too few days
- **WHEN** a station keeps 6 days in a period and the minimum is 10
- **THEN** the station-period is listed with its 6 days and carries no value

### Requirement: PeMS coverage report and format checks
The converter SHALL write a coverage report that lists each kept station with its nearest network ramp link of the freeway class within the configured distance and the days dropped by reason. It SHALL stop with the file name and line number when a file does not match the expected format, and it SHALL NOT read credentials.

#### Scenario: Report names the ramp
- **WHEN** an off-ramp detector lies 60 m from a network off-ramp link
- **THEN** the report lists the detector with that link

#### Scenario: Malformed file
- **WHEN** a station-hour line has fewer columns than the format requires
- **THEN** the converter stops and names the file and line
