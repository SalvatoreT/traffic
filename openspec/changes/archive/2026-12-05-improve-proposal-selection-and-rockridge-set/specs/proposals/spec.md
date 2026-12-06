# Spec Delta

## ADDED Requirements

### Requirement: Main-objective finalist pool keeps distinct places
Before full-hour rechecking, the search SHALL supplement the main finalist pool with up to `max(finalists / 3, 3)` valid screened packages ranked by the main objective's screening score at distinct sets of places, matching the per-objective finalist rule. Recorded finite-space benchmark cases SHALL retain their existing finalist rule.

#### Scenario: Same-place variants fill the top scores
- **WHEN** several non-dominated screened packages differ only in the intervention variant at one junction and outscore a package that acts at a different set of places
- **THEN** the distinct-place supplement forwards that other-places package to the full-hour recheck alongside the top-scoring variant

## MODIFIED Requirements

### Requirement: Near-duplicate options are folded
The search SHALL fold near-duplicate packages into one option before it picks the options, and SHALL keep the lightest option only if it survives the fold. Two packages whose through-car changes on side-street blocks are within the picture-distance limit SHALL NOT be folded when one cuts more through cars and the other has a smaller largest all-car rise on one block by more than the rise noise. The similarity thresholds are assumptions.

#### Scenario: Same places, other variant
- **WHEN** two finalists act at the same set of places and differ only in the variant at a place, such as the leg a filter sits on
- **THEN** one is kept and the other is recorded as folded into it

#### Scenario: One change apart, not different
- **WHEN** two finalists differ by at most one change (added, dropped or swapped) and neither beats the other under the paired comparison, or by more than the 1% floor when there are too few pairs
- **THEN** one is kept and the other is folded into it

#### Scenario: One change apart, clearly better
- **WHEN** a finalist with one more change beats the smaller one on the paired comparison
- **THEN** both are kept

#### Scenario: Same picture
- **WHEN** the distance between two finalists' through-car changes on the side-street blocks, `sum |a - b| / (sum |a| + sum |b|)` over the blocks averaged over periods and seeds, is at most 0.10, and neither cuts more through cars while the other has a smaller largest all-car rise by more than the rise noise
- **THEN** one is kept and the other is folded into it, with the distance recorded

#### Scenario: Same through picture, different single-block rise
- **WHEN** two finalists at different places have a through-car picture distance at most 0.10, and one removes more through cars while the other has a smaller largest all-car rise on one block by more than the rise noise
- **THEN** neither folds into the other, so both remain eligible for their respective objectives

#### Scenario: Which one is kept
- **WHEN** two packages are similar
- **THEN** the one with the larger reduction is kept if it wins the paired comparison, otherwise the one with fewer changes, then the smaller largest all-car rise, then the one an earlier search published, then the earlier finalist

#### Scenario: Nothing disappears silently
- **WHEN** a package is folded
- **THEN** the finalists table notes the package it folded into and why, the report has a "Similar packages" section, and `computed.similarity` lists the fold

### Requirement: A link that holds a whole ban set reads as the set
With ban sets on, the turn bans of a decoded seed, warm-start package, or checked link that make up a whole candidate ban set, including capped `top-k` sets, SHALL be folded into that set, the largest first, and the bans that are not part of a whole set SHALL stay single.

#### Scenario: Part of a set
- **WHEN** a link holds 2 of the 3 bans of a set
- **THEN** they stay two single turn bans

#### Scenario: Top-k ban set in a known package
- **WHEN** the search runs with `--ban-sets --max-turn-bans 5 --depth 6` and a seed holds the 5 turn bans of `top-5` plus 5 other changes
- **THEN** the 5 turn bans fold into `top-5`, the package counts as 6 interventions, and it is adopted and rechecked
