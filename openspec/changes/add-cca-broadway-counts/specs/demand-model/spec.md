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

### Requirement: Model-estimated turning movements stay out of the fit
Turning movements that a source estimates from location data or a model, not from a count, SHALL NOT enter the fit as count stations. They SHALL be kept in a separate file that labels them as estimates and names their source.

#### Scenario: Estimates in a traffic memo
- **WHEN** a memo gives turning movements from a location-data vendor because manual counts were not taken
- **THEN** the values go in the estimates file and no demand build reads them
