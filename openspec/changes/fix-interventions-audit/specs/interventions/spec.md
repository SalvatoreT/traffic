## MODIFIED Requirements

### Requirement: Modal filters
A modal filter on a link or node SHALL prevent cars from passing through it while leaving access to both sides, and routes SHALL adapt. A filter on a block that holds a local address SHALL NOT make trips to or from that block unroutable: they SHALL be served from the block's end junctions. ASSUMPTION: a block closed by a filter keeps no address of its own.

#### Scenario: Filtered street
- **WHEN** a modal filter is placed on a residential link used by through traffic
- **THEN** no car traverses it and affected trips re-route

#### Scenario: A filter on a block holding a local address
- **WHEN** a modal filter is placed on the block that a local trip starts or ends on
- **THEN** that trip is served from the block's end junctions and is not counted as unroutable

## ADDED Requirements

### Requirement: A speed hump slows both directions at the same place
A speed hump placed at a position along a link SHALL also slow the reverse link, at the same fraction of its own length. Hump positions in a scenario link SHALL be simulation meters along the link; the editor SHALL convert between them and the drawn geometry.

#### Scenario: Reverse link of a different length
- **WHEN** a hump sits 25 m along a 100 m link whose reverse is 150 m long
- **THEN** the reverse link's hump sits 112.5 m from its own start

#### Scenario: Drawn geometry shorter than the link
- **WHEN** a link's drawn geometry is shorter than its simulated length and a hump is placed near its end
- **THEN** the scenario link stores the position in simulation meters and decoding it gives the same position
