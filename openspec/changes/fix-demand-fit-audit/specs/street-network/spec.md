## ADDED Requirements

### Requirement: Turn lanes apply only at the way's own end
The importer SHALL attach a way's `turn:lanes` only to a link whose end is the OSM way's own end in the direction of travel, not to an end where the bounding box or the extent cut the way. A lane SHALL count as a left lane when every one of its `;`-separated tokens is `left`, `slight_left`, `sharp_left` or `reverse`.

#### Scenario: Way cut by the extent
- **WHEN** a way tagged `turn:lanes=left|through` is cut by the extent before its last node
- **THEN** the link that ends at the cut has no marked left lane

#### Scenario: Combined token
- **WHEN** a way ends with `turn:lanes=left;slight_left|slight_left|through`
- **THEN** the link has two marked left lanes

### Requirement: A roundabout way is one-way without a oneway tag
The importer SHALL treat a way tagged `junction=roundabout` and no `oneway` tag as one-way in its drawn direction.

#### Scenario: Untagged ring way
- **WHEN** a ring way carries `junction=roundabout` and no `oneway`
- **THEN** no reverse link is built for it

### Requirement: A directional stop sign on a shared node applies to the way that ends there
For a `highway=stop` node with `direction=forward` or `backward` that several ways share, the importer SHALL mark the stop on the approaches of the ways that end at the node in that direction. Where no way ends there, every way's approach in that direction SHALL take it, as before.

#### Scenario: Stop at a T junction
- **WHEN** a stop node with `direction=forward` is the last node of a side street and a middle node of the through street
- **THEN** only the side street's approach stops

### Requirement: Study-area corners are chosen inside the boundary
Where boundary streets cross more than once, the importer SHALL choose the crossing nearest the centroid of the boundary ways' vertices, not the bounding-box center.

#### Scenario: Dual carriageway
- **WHEN** a boundary street has two carriageways and the bounding-box center lies outside the polygon
- **THEN** the corner is on the carriageway nearer the boundary's centroid

### Requirement: Signal observations compare sorted periods
The importer SHALL treat two observations of one signal as one timing when their cycles match and their periods are the same set, in any order.

#### Scenario: Periods in different order
- **WHEN** two observations list `pm_peak, am_peak` and `am_peak, pm_peak` with the same cycle
- **THEN** the node has one timing with both approaches
