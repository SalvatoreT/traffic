## MODIFIED Requirements

### Requirement: A slip link counts on the legs it joins
For a counted intersection leg, an unnamed one-way link that leaves the leg's street where the leg's approach link starts, or joins it where the leg's exit link ends, with its other end within the node radius of the intersection, SHALL be part of the leg's links when its far end reaches another leg of the same count. A movement that can use such a link SHALL NOT be a movement constraint, and the report SHALL say so.

#### Scenario: Right-turn slip
- **WHEN** a slip leaves the east leg upstream of the signal and joins the north leg downstream of it
- **THEN** the east entering and north leaving stations include the slip link and the east-to-north movement has no station

#### Scenario: Slip of a neighboring junction
- **WHEN** a slip leaves the south leg's street within the node radius but ends on a node that no other leg of the count uses
- **THEN** the south leg's stations do not include the slip link

## ADDED Requirements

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
