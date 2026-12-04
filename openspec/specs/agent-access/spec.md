# agent-access Specification

## Purpose
TBD - created by archiving change llm-friendly. Update Purpose after archive.

## Requirements

### Requirement: Text pages for language models
The site SHALL publish `/llms.txt`, `/llms-full.txt` and a text version of each tab as static files generated from the data files and the docs, each stating the date and input hashes it was generated from, the calibration status and that results are a simulation, not a forecast. Numbers computed on inputs that differ from the files served SHALL be marked out of date. The overview page SHALL carry the table of today's cars an hour on every side-street block, by period, under "Street by street". No generated page or index SHALL name a Streets page, and the retired path `/streets.md` SHALL answer with a permanent redirect to `/index.md`.

#### Scenario: Stale proposals
- **WHEN** the proposals file was computed on a different demand hash
- **THEN** `/proposals.md` says "Out of date" and still lists the proposals

#### Scenario: Missing page
- **WHEN** a generated page has not been published
- **THEN** its path answers 404, not the app page

#### Scenario: Street table
- **WHEN** an agent reads `/index.md`
- **THEN** it finds a "Street by street" section with one row per side-street block and the all-car and through-car counts for each period

#### Scenario: Old Streets page
- **WHEN** an agent requests `/streets.md`
- **THEN** the response is a 301 to `/index.md`

### Requirement: No server-side run
The site SHALL NOT offer an endpoint that runs a scenario, and `/llms.txt` SHALL say so.

#### Scenario: Reading llms.txt
- **WHEN** an agent reads `/llms.txt`
- **THEN** it is told to run the model locally

### Requirement: Headless scenario runs
`npm run simulate` SHALL run one scenario from a link or an interventions file on the same WASM build as the app, at the app's seed, run length and demand by default, and print JSON with the inputs, baseline and scenario figures for the side streets inside the study area, whether either run is oversaturated, unplaced interventions and per-block changes. It SHALL NOT print whole-network figures such as trip times, delay, completed or unroutable trips, walking and biking indicators or network counts. It SHALL exit non-zero with a message for an undecodable link or missing data.

#### Scenario: Same as the app
- **WHEN** a published proposal's link is run at seed 1
- **THEN** the through cars an hour equal the app's after a full hour

### Requirement: Finding places
`--find` SHALL list the blocks and intersections that match street names with the link item for every intervention that can be placed there.

#### Scenario: Two streets
- **WHEN** the query names two streets that meet
- **THEN** the intersection is listed first with its filter, circle, control, diverter and turn-ban items

### Requirement: Human page unchanged
The app's page SHALL change for people only by a "For AI agents" footer link.

#### Scenario: Screenshot
- **WHEN** the home page is compared with and without that link
- **THEN** only the footer differs

### Requirement: Share links in text pages
The generated proposals page SHALL give each package's share link beside its scenario link.

#### Scenario: Proposals page
- **WHEN** `proposals.md` is generated
- **THEN** every package lists `Share link: <site>/p/<slug>` and its scenario link

### Requirement: Check modes only print
`explore --check-singles` and `--check-subsets` SHALL enter check mode without `--check`. `--check-singles` SHALL score every candidate alone over the given periods, seeds and screening length, print one row each (type, label, link, through cars before and after, largest all-car rise and its block, score) and say which periods, seeds and run length it ran. Any check flag SHALL refuse `--out` and `--report` and SHALL NOT write the proposals or report files.

#### Scenario: Singles alone
- **WHEN** `explore --check-singles` runs with no `--check`
- **THEN** it prints the singles table and exits without a search and without writing a file

#### Scenario: Output paths refused
- **WHEN** a check flag is given with `--out`
- **THEN** it exits with a usage error and writes nothing

### Requirement: Search options for objectives
`explore` SHALL accept `--objectives` (`all` or a list of `most-removed`, `no-closures`, `least-detour`, `fewest-changes`, `no-turn-bans`, `most-removed-no-turn-bans`), and SHALL write each option's objectives and residents' detour into the proposals file and the report. It SHALL NOT accept a detour weight.

#### Scenario: One objective
- **WHEN** `explore` runs with `--objectives most-removed`
- **THEN** only the main beam runs and options carry only that tag when they win it

### Requirement: Agents can run redistribution diagnostics locally
The local CLI SHALL accept intervention/cohort selectors and baseline, closure-only, and package variants. Its machine-readable export SHALL preserve the UI's versioned evidence contract and full provenance, coverage, effects, uncertainty, and health. It SHALL run without a web server or upload write. Invalid selectors or incompatible evidence SHALL produce actionable errors or explicit unavailable states.

#### Scenario: Reproducing a neighborhood detour question
- **WHEN** an agent supplies a valid Colby/North selection, package link, period, and seed schedule to the local CLI
- **THEN** it can export the legal bypass check and requested scenario comparisons with enough provenance and coverage information for the UI or another agent to interpret the result

#### Scenario: Inputs do not match a stored diagnostic
- **WHEN** network, demand, simulator, settings, or diagnostic versions differ from stored evidence
- **THEN** the CLI rejects incompatible reuse or marks the missing comparison unavailable rather than attaching a stale route explanation to fresh aggregate flows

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
