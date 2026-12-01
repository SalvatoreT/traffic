## MODIFIED Requirements

### Requirement: Local trips start and end along the block
A locally starting or ending car SHALL use the same physical curb location for the same request across scenarios. A legal baseline route SHALL identify its curb blocks when the demand provides only nodes. A gate or a block shorter than 20 m SHALL retain its junction endpoint, and so SHALL a block that a modal filter closes in both directions. Drivers SHALL obey the scenario's movement and access restrictions and the existing insertion gaps [Treiber2000].

#### Scenario: Filter at the origin junction
- **WHEN** an origin junction is filtered and a legal route still serves the requested curb
- **THEN** a local driver can enter from the curb without crossing the filtered junction

#### Scenario: Gate trips
- **WHEN** a trip starts at a gate
- **THEN** it enters at the start of its first link and its gate endpoint stays fixed across scenarios

#### Scenario: A filter changes the route
- **WHEN** the ordinary approach to a local address is closed
- **THEN** the car may reach that address on another legal approach and an inaccessible address yields an unserved request

#### Scenario: A filter on the address block
- **WHEN** a modal filter closes the block that holds a local address
- **THEN** trips to and from it use the block's end junctions and are not unserved

## ADDED Requirements

### Requirement: Trip diagnostics follow the driven trail
Detour, loop and free-flow figures of a trip SHALL be measured from the node where its first driven link starts, so a trip that begins mid-block is compared with the shortest route from where it drove.

#### Scenario: Stale origin
- **WHEN** a trip record names an origin node other than the start of its first link
- **THEN** its shortest length, free-flow length and node visits are those of the trail's own start
