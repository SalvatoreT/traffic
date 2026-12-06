## ADDED Requirements

### Requirement: Selecting does not move the page

Hovering, focusing or tapping a street, a change or a list row on a proposal card SHALL NOT change the size or position of anything on the page, and SHALL NOT scroll it. The readout SHALL keep one fixed height in every card arrangement and scroll its own content when that is longer. The "Show on map" control SHALL lie over the card, under its pinned header, and take no space in the layout.

#### Scenario: Pointer across the card map

- **WHEN** the pointer moves across streets and changes on a card map, with the card's header pinned
- **THEN** the page's scroll position and the position of everything on the card stay the same

#### Scenario: Long readout

- **WHEN** a change with several redirect tables is selected
- **THEN** the readout keeps its height and its content scrolls inside it

#### Scenario: Show on map appears

- **WHEN** a selection exists and the map is mostly out of view
- **THEN** "Show on map" appears under the card's header and no content moves
