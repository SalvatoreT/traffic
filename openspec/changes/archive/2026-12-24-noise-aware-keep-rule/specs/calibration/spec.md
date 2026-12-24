## ADDED Requirements

### Requirement: The keep rule scores count lines on pooled seeds
`tools/keep-rule.ts` SHALL decide whether a candidate model is no worse than a baseline. It SHALL score four count lines: recent counts in the PM and the AM peak, fitted on the shipped demand and held out on the cross-validation demand. A line's score SHALL be the number of stations whose mean flow over all seeds of the side is under GEH 5.

#### Scenario: Twenty seeds
- **WHEN** a side has seeds 1 to 20
- **THEN** each station has one mean over the 20 runs and one GEH, and the seeds are not split into sets

### Requirement: The keep rule allows for seed noise
A count line SHALL be worse only when a one-sided bootstrap test over whole seed runs, with both sides moved to their common mean, gives p < 0.05 for a drop at least as large as the one observed [EfronTibshirani1993]. The p-value SHALL be (count + 1) / (resamples + 1) [PhipsonSmyth2010].

#### Scenario: One station changes sides
- **WHEN** a candidate passes one station fewer than the baseline on a line and resampled runs often give a drop as large
- **THEN** the line is reported as no different and does not fail the rule

#### Scenario: Many stations move together
- **WHEN** a candidate's shift is large against the spread between seeds and carries several stations across the limit together
- **THEN** the shift is not counted as noise and the line is reported as worse

#### Scenario: A drop beyond the noise
- **WHEN** fewer than 5% of resamples give a drop as large as the candidate's
- **THEN** the line is reported as worse and the candidate fails the rule

### Requirement: The keep rule needs enough seeds
The keep rule SHALL give a verdict only when both sides have at least 20 seeds, the same periods, and, within each side and demand view, one simulator fingerprint and one demand hash. It SHALL name missing seeds and mixed inputs.

#### Scenario: Ten seeds
- **WHEN** a side has ten seeds
- **THEN** the report shows the scores and says that there is no verdict

#### Scenario: Mixed demand
- **WHEN** the runs of one side and view carry two demand hashes
- **THEN** the tool stops and names them

### Requirement: Pass or fail lines are judged on the pooled seeds
Stability (D16) in each period given, the PM headline shares (D5) and the PM and AM whole-street traversals SHALL be judged on the pooled seeds with their published thresholds. A candidate SHALL fail the keep rule when it fails one of them that the baseline passes.

#### Scenario: The baseline fails too
- **WHEN** both sides fail a pass or fail line
- **THEN** the report shows it and the line does not fail the candidate

### Requirement: The keep report separates no worse from better
The keep report SHALL state for each count line both scores, the p-values for worse and for better, the smallest drop that would have counted as worse, and the stations that changed sides. It SHALL state whether any line improved beyond the noise.

#### Scenario: Neither worse nor better
- **WHEN** no line is worse and none is better
- **THEN** the report says that the candidate passes and that no line improved
