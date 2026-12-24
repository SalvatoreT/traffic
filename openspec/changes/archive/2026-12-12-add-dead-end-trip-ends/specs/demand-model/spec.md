## ADDED Requirements

### Requirement: A cul-de-sac takes the trip ends of the land along it
When `local.deadEndFrontage` is set, the closed end of a residential cul-de-sac that no same-side census block centroid reaches within `local.spreadRadiusM` SHALL also take, in equal parts with the block's other nodes, every block whose centroid lies within that distance of its street. Other nodes SHALL be assigned as before, and the fit report SHALL name each closed end that takes blocks.

#### Scenario: Long cul-de-sac off an arterial
- **WHEN** a block's centroid is 160 m from a cul-de-sac's closed end, 140 m from its junction and 100 m from the street between them
- **THEN** the block loads both the junction and the closed end, half each when no other node is within the radius

#### Scenario: Switch absent
- **WHEN** `local.deadEndFrontage` is not set
- **THEN** the closed end takes trip ends only by the node-distance rule
