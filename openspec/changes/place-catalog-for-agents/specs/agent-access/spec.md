## ADDED Requirements

### Requirement: Place pages
`npm run data:llms` SHALL write `/places.md` and one page `/places/<street>.md` for each named street with a block or an intersection inside the study area. Each SHALL open with the same header as the other text pages. A street page SHALL list the street's blocks and intersections inside the study area and, under each, every intervention the app offers there in the app's words with its link item, made by the same code as `npm run simulate -- --find`.

#### Scenario: Items round-trip
- **WHEN** every link item on the street pages is decoded on the network the pages were generated from
- **THEN** each places exactly one intervention and none is reported unplaced

#### Scenario: Intersection of two streets
- **WHEN** an intersection inside the study area joins two named streets
- **THEN** it is listed, with the same items, on both streets' pages

### Requirement: Place page contents
A turn ban on a street page SHALL be described by the direction of travel, the street it starts on, the kind of turn and the street it turns onto. A side-street block SHALL show today's all cars and through cars an hour for each period with a stored baseline, marked "Out of date" when that baseline was computed on other inputs. `/places.md` SHALL link every street page and list every block and intersection with the page or pages that hold it.

#### Scenario: Turn ban wording
- **WHEN** a turn ban is listed
- **THEN** its text names the direction of travel and says whether it is a left turn, a right turn, straight on or a U-turn

#### Scenario: Index lookup
- **WHEN** an agent reads `/places.md`
- **THEN** it finds every block and intersection inside the study area with a link to a street page that lists it

### Requirement: Place pages served
The Worker SHALL serve `/places.md` and `/places/<slug>.md` from the bucket like the other text pages, and SHALL answer 404 for a street path that was not published or whose slug is not lowercase letters, digits and single dashes.

#### Scenario: Unknown street
- **WHEN** an agent requests `/places/no-such-street.md`
- **THEN** the response is a 404, not the app page

### Requirement: Link-building steps for agents that cannot run code
`/llms.txt`, `/places.md` and `/llms-full.txt` SHALL give the steps for building a scenario link from the place pages and handing it to a person, with the area id, the period ids and a worked example from the area's own network. The steps SHALL say that opening the link runs the simulation in that person's browser and that the agent does not see that run, and SHALL point to `/proposals.md` for figures an agent can quote.

#### Scenario: Reading llms.txt
- **WHEN** an agent reads `/llms.txt`
- **THEN** before the list of text pages it finds the steps, the period ids and a link to `/places.md`
