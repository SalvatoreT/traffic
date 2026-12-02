## MODIFIED Requirements

### Requirement: Baseline by reason file
`npm run data:results` SHALL also write `results/<area>/baseline-intents.json`: per demand period, today's through cars an hour in total and by intent and the links each intent's cars used, at the stored results' seed and run length, with the network hash, demand hash and simulator fingerprint. For an area that defines corridors it SHALL also store, per period, the same through cars by corridor, direction and intent, the cars that cross between the west and east bounding streets, and the number that use a second corridor, with the corridor definitions and a hash of their settings. For each flow it SHALL store the flow's side-street passages: the side-street links they use with cars an hour, and the nodes where they start and end with passages an hour. A passage is a run of side-street links with a link before and after it, and a run the car had not finished by the end of the hour is left out. The table SHALL come from a traced run at the same seed and run length, using the simulator's own intent for each car, and the run SHALL stop if the traced run's through cars by intent differ from the baseline's or if the flows do not add up to the total. When a run needs both a period's baseline figures and its corridor table, it SHALL make one traced run and take the baseline figures from it (tracing changes nothing a run computes). A file whose inputs match SHALL be reused, the corridor table SHALL be recomputed when the corridor settings change or a flow lacks its passages, and `--baselines-only` SHALL run only these baselines.

#### Scenario: Stale file
- **WHEN** the demand file changes
- **THEN** the app ignores the file until it is regenerated, and the Assumptions tab shows its cards without maps

#### Scenario: Table adds up
- **WHEN** the corridor table is written for a period
- **THEN** its flows sum to the period's `totalVph` and each flow's reasons sum to the flow

#### Scenario: Settings change
- **WHEN** a corridor name or street list in the area config changes
- **THEN** the next run recomputes the corridor tables and leaves the rest of the file unchanged

#### Scenario: One traced run per period
- **WHEN** `--baselines-only --force` runs for an area with corridors and three periods
- **THEN** it makes three simulations, and the file is byte-identical, apart from `computed`, to one made with a separate untraced baseline run per period

#### Scenario: Passages added to an older file
- **WHEN** `--baselines-only` runs on a current file whose flows have no passages
- **THEN** it makes one traced run per period and adds the passages, and every other figure in the file is unchanged

#### Scenario: A car that leaves and re-enters the side streets
- **WHEN** a car drives a side street, then a border street, then another side street
- **THEN** it makes two passages, each starting and ending at the border street, and is counted once in its flow
