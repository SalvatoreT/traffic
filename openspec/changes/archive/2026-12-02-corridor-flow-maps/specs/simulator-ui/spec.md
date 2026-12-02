## MODIFIED Requirements

### Requirement: Where cars cut through
The Assumptions tab SHALL show a section "Where cars cut through" above "Why cars cut through". It SHALL state that its contents are hypotheses and show today's through cars by corridor and direction as one card per flow, heaviest flow first in the default period. Each card SHALL give the flow's cars an hour and share of all through cars for every period, a static map of the flow's typical path in the default period, the path in words, and a closed disclosure with the reasons. The section SHALL fold small flows into one last card and state the limit as a presentation choice, and SHALL give all through cars per period after the cards.

#### Scenario: Headline rows
- **WHEN** the stored baseline matches the loaded model and has a corridor table
- **THEN** each flow at or above the fold share in some period is a card with its corridor, direction, cars an hour and share per period, and no card is named after a freeway ramp or "Other"

#### Scenario: Map with its figures
- **WHEN** the stored baseline holds a flow's side-street passages
- **THEN** its card shows a map with the dashed violet line, width by cars an hour, arrowheads for direction, From and To labels, an img role, a text alternative and the OpenStreetMap attribution, in light and dark themes

#### Scenario: Lines run border to border
- **WHEN** a flow's map is drawn
- **THEN** it draws only side-street links, every line starts and ends where it meets a border street or the edge of the area, and a piece that does not connect back to one at both ends is not drawn

#### Scenario: No cars in the default period
- **WHEN** a headline flow has no cars in the default period
- **THEN** its map shows the period where it has the most cars and names that period

#### Scenario: Smaller flows
- **WHEN** a flow is below 5% of the through cars in every period
- **THEN** it is listed only inside the closed disclosure of the "Smaller flows" card, the cards add up to all through cars, and the page says the totals include every flow

#### Scenario: Notes
- **WHEN** the cards are shown
- **THEN** the section says how many through cars drive at least a set share of their side-street distance in a second corridor and how many cross between the west and east bounding streets, and on phones the cards are one column without horizontal page scroll

#### Scenario: Reasons stay available
- **WHEN** a person opens "Why these cars are here" on a card
- **THEN** it lists the streets of the corridor and the reasons for that flow with their Observed counts or Assumed labels, cars an hour per period and the arterial each would otherwise use

#### Scenario: Missing or stale baseline
- **WHEN** the stored baseline is absent, stale or has no corridor table
- **THEN** the section shows its text and a short note, with no cards

#### Scenario: Older file
- **WHEN** the stored corridor table has no passages
- **THEN** each card shows its figures and reasons and says it has no map

### Requirement: Reason maps
Each reason card SHALL show a static map of that reason's typical path in the baseline of the default period, and say so. The map SHALL show the study area outline, quiet streets and the boundary street names, the path as the live highlight's dashed violet line with width by cars an hour, arrowheads for direction and labeled start and end, with an img role, a text alternative, and the OpenStreetMap attribution, in light and dark themes. On every static path map, arrowheads SHALL be filled with the casing color, outlined in the line color and wider than the line, and an arrowhead SHALL be left out when another on the same street, pointing the same way, is within 220 m (ASSUMPTION: display spacing).

#### Scenario: Map matches its text
- **WHEN** a card shows a map
- **THEN** the one-sentence description under it is the one the Results panel gives for the same path, and the arrows agree with it

#### Scenario: Arrows on a heavy line
- **WHEN** a path runs about 900 m along one street at the widest line
- **THEN** its arrowheads stand out from the dashes in both themes and there are no more than one per 220 m of that street
