## MODIFIED Requirements

### Requirement: Period-specific checks and confirmation
Search and reference checks SHALL evaluate the baseline and proposed movement graph in each searched period. The access check SHALL reject a package that strands an in-study node or an in-study car block the baseline does not strand: a block that stays open but that no car can enter from a gate or leave toward one. A block closed outright by a filter is exempt. Publication and objective tags SHALL use confirmation health for the frozen shortlist.

#### Scenario: Closure leaves only a timed prohibited turn
- **WHEN** a package cuts the last available access in a searched period
- **THEN** the package fails the access check for that period

#### Scenario: Block sealed at both ends
- **WHEN** leg filters at both end junctions of one block close its legs while the cross streets stay open
- **THEN** no node is stranded but the package fails the access check, naming the block

#### Scenario: Unhealthy confirmation
- **WHEN** a shortlisted option fails a required confirmation check
- **THEN** it cannot receive a winning objective tag

## ADDED Requirements

### Requirement: The displacement rule reads the figures as published
The displacement rule SHALL use the figures rounded as the proposals file stores them, so that applying it to a finished file drops the same options as the run that wrote it. A change to what is published SHALL change the reporting method; the method is `paired-t-4`.

#### Scenario: Reapplying the rule
- **WHEN** the rule runs on a stored file whose figures are the rounded output of a run
- **THEN** it drops the options the run dropped

### Requirement: Redistribution items keep their change label
A stored redistribution item SHALL carry the label of the change that holds its intervention, including the shared label of a ban set's bans, and a stored diagnostic SHALL report the current reporting method.

#### Scenario: A ban set among other changes
- **WHEN** a package holds a ban set followed by a filter
- **THEN** the items traced for the set's bans are labeled with the set and the filter's item with the filter
