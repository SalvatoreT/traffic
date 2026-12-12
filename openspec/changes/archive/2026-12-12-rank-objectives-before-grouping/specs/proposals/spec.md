## MODIFIED Requirements

### Requirement: Search for low-harm packages
The project SHALL provide a search that evaluates sets of interventions in the simulation and returns packages that reduce cut-through traffic on streets inside the study area, measured as through cars per hour, while limiting the largest increase in all traffic (through cars and local trips together) on any single inside street block past an assumed noise band. By default, the search score SHALL subtract `0.5` percentage points of cut-through reduction per vehicle per hour of that largest all-traffic increase past its noise band (`harm_weight = 0.5`, ASSUMPTION), configurable via `--harm-weight`, and recorded in the proposals file's effective run settings. The proposals file SHALL report each package's cut-through as baseline and scenario cars per hour and the percent change, SHALL report the side-street block with the largest raw increase in through cars per hour, averaged over the same periods and seeds, and for each period the block with the largest raw all-traffic increase with its through-car part, and SHALL report the block behind the search's ranking penalty separately from those. The largest raw all-traffic rise on one block SHALL be a selection criterion of its own beside the score: the choice of options SHALL keep a package whose largest raw rise is smaller than another's by more than the noise of the two rises, and SHALL settle otherwise equal costs in favor of the smaller largest raw rise. The score and its weight SHALL stay as they are. The report's finalists table SHALL name the all-traffic block behind the ranking penalty when the penalty is positive and say that no block passed its band otherwise, and SHALL show each finalist's largest raw all-traffic rise with its paired interval. The search's check mode SHALL report the penalty the same way. The file SHALL be versioned so that readers can tell files that report a distance, files that report one all-traffic worst block, files that report both measures, and files that also record provenance, paired intervals and the raw maximum.

#### Scenario: Running the search
- **WHEN** a contributor runs the search for an area
- **THEN** it writes a proposals file whose packages were each rechecked over the full hour, every searched period and several seeds, with cut-through in cars per hour

#### Scenario: Default spillover penalty weight
- **WHEN** the search runs without an explicit `--harm-weight` flag
- **THEN** it ranks packages using `harm_weight = 0.5` (0.5 percentage points of cut-through reduction per vehicle per hour of ranking penalty past the noise band) and records `0.5` in `computed.settings.harmWeight`

#### Scenario: A package that moves traffic next door
- **WHEN** a candidate package removes cut-through from one block by adding a large amount of all traffic to another inside block
- **THEN** its ranking penalty reflects that worst block and it ranks below packages with the same reduction and less penalty

#### Scenario: A package that only shortens through trips
- **WHEN** a package changes how far through cars drive on local streets but not how many of them use those streets
- **THEN** its reduction is zero

#### Scenario: Through cars on a block
- **WHEN** a package is rechecked
- **THEN** each block's through-car flow comes from the simulator's per-link cut-through counters over the same window as its all-car flow, and is never larger than its all-car flow

#### Scenario: No block gains through traffic
- **WHEN** no block's average through-car change is an increase
- **THEN** the file still names the block with the largest raw change and its value, and the readers say only that no block gains on average

#### Scenario: Per-period all traffic
- **WHEN** a package is published
- **THEN** each searched period reports the block with the largest raw all-traffic increase with its before and after cars per hour and how much of the change is through cars, and separately the block behind the ranking penalty and the penalty after its band

#### Scenario: A wide band hides the largest rise from the penalty
- **WHEN** one block rises by 40.5 all cars an hour inside a band of 48.6, and another rises by 19.5 against a band of 10.5, on ten matched seeds
- **THEN** the penalty is 9.0 on the second block, the first block is still reported as the largest raw rise, and its paired interval of +24.1 to +56.9 reports a resolved increase apart from the band

#### Scenario: Every increase inside its band
- **WHEN** no block's all-traffic increase passes its band
- **THEN** the penalty is zero, no block is named as the penalty block, the finalists table says none passed its band, and the largest raw rise is still reported

#### Scenario: Fewer than ten pairs
- **WHEN** a rise has fewer than ten matched seed pairs
- **THEN** its paired effect reports insufficient evidence for the sign of the change, whatever its size against the band

#### Scenario: Equal costs, different largest rises
- **WHEN** two packages tie on the measure of an objective and on the number of changes, and one has the smaller largest raw rise
- **THEN** that one wins the objective

#### Scenario: Some removal traded for a smaller largest rise
- **WHEN** a package removes 31% with a largest raw rise of +40.5 (paired half width 16.4) and a larger package removes 30% at the same penalty with a largest raw rise of +15 (half width 5)
- **THEN** the larger package is not dropped as dominated or as no better than a simpler package, and the score still picks the first for most cut-through removed

### Requirement: Consistent chosen options
The options chosen SHALL be listed by through cars removed an hour, largest first, as published to one decimal. Ties SHALL go to the option with fewer changes, then to the smaller largest all-car rise on any block in any period. The order SHALL follow the figures the file publishes, which are the confirmation runs when there are any, and SHALL be kept apart from how the options were selected. A larger package SHALL be dropped for a smaller package that cuts through cars at least as much, or that it does not beat on through cars, only when the smaller package does not have a clearly higher ranking penalty (more than `NOISE_FLOOR_VEH_H` higher), its own largest all-car rise on one block is not smaller than the smaller package's by more than the noise of the two rises, in a pool ranked by the search score only when its score is not strictly higher than the smaller package's with a lower penalty, and in the least-detour pool only when the smaller package also does not have a longer resident detour. A score lead built only from a through-car gain the paired comparison cannot resolve, at no lower penalty, SHALL NOT keep the larger package: simplicity settles it. Equal scores SHALL go to the smaller package. `forced` SHALL bypass only the check against simpler packages, as before. The fewest-changes objective SHALL keep its own eligibility rule and the least-detour objective its delay comparison.

#### Scenario: More changes, less effect
- **WHEN** a finalist has more interventions than another finalist, cuts through cars less, does not lower the ranking penalty by more than `NOISE_FLOOR_VEH_H`, does not score higher with a lower penalty, and does not have a clearly smaller largest all-car rise
- **THEN** it is not listed, and its note says a smaller finalist cuts through cars at least as much

#### Scenario: More changes, less effect, clearly less spillover
- **WHEN** a finalist has more interventions than another finalist and cuts through cars less, but lowers the ranking penalty by more than `NOISE_FLOOR_VEH_H`
- **THEN** it is kept in the pool so it can compete for the score-ranked objectives

#### Scenario: A higher score within the penalty noise floor
- **WHEN** a three-change package removes 45% with penalty 20 (score 35) and a four-change package removes 44% with penalty 12, 10 or 9.9 (score 38, 39 or 39.05), whether or not the four-change package is `forced`
- **THEN** in each of the six cases the four-change package survives both size checks and wins most cut-through removed, and the three-change package is still listed first by through cars removed

#### Scenario: Dominated, tied or within noise
- **WHEN** the four-change package has penalty 25 (dominated), penalty 18 (score 35, a tie), or removes 45.5% at penalty 20 (a higher score from a gain the comparison cannot resolve)
- **THEN** the three-change package wins most cut-through removed, and the four-change package's note says it is dominated or does not beat the simpler finalist

#### Scenario: Order
- **WHEN** options remove 30, 20, 30 and 50 through cars an hour, the first with three changes and the third with two
- **THEN** they are listed 50, 30 (two changes), 30 (three changes), 20, and numbered in that order

#### Scenario: Confirmation reorders
- **WHEN** the confirmation runs rank two options differently from the runs that chose them
- **THEN** the file lists them in the confirmation order

### Requirement: Stable options
When a package no earlier search published is not beaten by one an earlier search published on through cars, has at least as much harm (within the harm noise floor) and no fewer interventions, the earlier package SHALL be listed and the new one dropped with a note saying so, unless the new package's largest all-car rise on one block is smaller than the earlier one's by more than the noise of the two rises, or, in a pool ranked by the search score, the new package has a strictly higher score and a lower penalty. "Beats" SHALL mean that the interval of the per-seed difference in through cars, with the two packages paired on the same seeds, lies on the side of the new package and the mean difference is at least the practical floor of the reduction. With fewer paired runs than the comparison needs, or runs that are not the same pairs, only the practical floor on the means SHALL apply, and the output SHALL say that the evidence is insufficient. A package an earlier search published SHALL be dropped for dominance only by a package that beats it. In the pool the least-detour objective chooses from, an earlier package SHALL NOT be kept over a new one whose residents' detour is lower: the paired interval of the difference lies above zero, or, with too few pairs, the means differ by more than the detour tie. The list SHALL always include its lightest option.

#### Scenario: Within noise
- **WHEN** a new package cuts through cars 2 points more than a published one on average, but the per-seed differences change sign so that their interval includes zero
- **THEN** the published one is listed

#### Scenario: A lead on every seed
- **WHEN** a new package cuts through cars 2 points more than a published one on average, by a similar amount on every seed
- **THEN** the new one is listed and the published one is dominated

#### Scenario: Lower detour
- **WHEN** a new package is within noise of a published one on through cars, with no less harm and no fewer interventions, and its residents' detour is lower on the paired comparison
- **THEN** the published one does not block it in the least-detour pool, and the new one can win least detour

#### Scenario: Higher score with a lower penalty
- **WHEN** a published three-change package removes 45% with penalty 20 and a new four-change package removes 44% with penalty 12
- **THEN** the published one does not block the new one, which wins most cut-through removed

#### Scenario: Higher score at the same penalty
- **WHEN** a new package of the same size removes 46% against a published one's 45% at the same penalty, a gain the comparison cannot resolve
- **THEN** the published one is listed and wins most cut-through removed

#### Scenario: Clearly better
- **WHEN** a new package beats a published one, with no more harm or interventions
- **THEN** the new one is listed and the published one is dominated

#### Scenario: Too few runs
- **WHEN** fewer paired runs exist than the comparison needs
- **THEN** only the practical floor on the means screens the packages and the output labels the evidence insufficient

### Requirement: Near-duplicate options are folded
The search SHALL fold near-duplicate packages into one option only after every objective has chosen its winner, so grouping never removes a package an objective prefers. A package left in any objective's pool that is similar to a winner SHALL fold into the first such winner in the published order; the other packages of the main pool SHALL fold among themselves. Two winners SHALL NOT fold into each other, even when they are similar. Two packages SHALL NOT be folded, whatever their places, changes or through-car picture, when one cuts more through cars and the other has a smaller largest all-car rise on one block by more than the rise noise. The similarity thresholds are assumptions.

#### Scenario: Same places, other variant
- **WHEN** two finalists act at the same set of places and differ only in the variant at a place, such as the leg a filter sits on, and neither trades removal for a clearly smaller rise
- **THEN** one is kept and the other is recorded as folded into it

#### Scenario: Same places, the variant wins an objective
- **WHEN** a diverter removes 28.5% with penalty 21 and, at the same places, a filter removes 26.4% with penalty 12, so the filter scores higher, and the diverter beats it on through cars
- **THEN** the filter wins fewest changes and most cut-through removed, and the diverter, when it wins no objective, is recorded as its variant

#### Scenario: Two winners that are near-duplicates
- **WHEN** the diverter wins most cut-through removed without turn restrictions and the filter at the same places wins the score-ranked objectives
- **THEN** both are listed, each with its own tags, and neither is folded

#### Scenario: One change apart, not different
- **WHEN** two finalists differ by at most one change (added, dropped or swapped) and neither beats the other under the paired comparison, or by more than the 1% floor when there are too few pairs, and neither trades removal for a clearly smaller rise
- **THEN** one is kept and the other is folded into it, after the objectives have chosen

#### Scenario: One change apart, clearly better
- **WHEN** a finalist with one more change beats the smaller one on the paired comparison
- **THEN** both are kept

#### Scenario: Same picture
- **WHEN** the distance between two finalists' through-car changes on the side-street blocks, `sum |a - b| / (sum |a| + sum |b|)` over the blocks averaged over periods and seeds, is at most 0.10, and neither cuts more through cars while the other has a smaller largest all-car rise by more than the rise noise
- **THEN** one is kept and the other is folded into it, with the distance recorded, after the objectives have chosen

#### Scenario: Same through picture, different single-block rise
- **WHEN** two finalists have a through-car picture distance at most 0.10, the same places or one change between them, and one removes more through cars while the other has a smaller largest all-car rise on one block by more than the rise noise
- **THEN** neither folds into the other, so both remain eligible for their respective objectives

#### Scenario: Which one is kept
- **WHEN** two packages of the main pool are similar and neither is an objective's winner
- **THEN** the one with the larger reduction is kept if it wins the paired comparison, otherwise the one with fewer changes, then the smaller largest all-car rise, then the one an earlier search published, then the earlier finalist

#### Scenario: Nothing disappears silently
- **WHEN** a package is folded
- **THEN** the finalists table notes the package it folded into and why, the report has a "Similar packages" section, and `computed.similarity` lists the fold

### Requirement: Variants on the kept option
Each published option SHALL carry the packages folded into it as `variants`, each with a scenario link, one plain line per difference against the option, why it was folded, its origin, its through cars an hour before and after with the seeds and role of the runs behind them, its largest all-car rise on one block (`largestRiseVehPerHour`), and its residents' detour per trip (`residentsDetour.secondsPerTrip`, null when unavailable), so readers can compare its costs with the option's. A variant SHALL NOT be a proposal: it has no share path, stored result, picture or preview card.

#### Scenario: Swap at one place
- **WHEN** a folded package has a different change at the same place as one of the option's
- **THEN** its line reads "Use <its change> instead of <the option's change>"

#### Scenario: Added or dropped change
- **WHEN** a folded package has one more change than the option, or one fewer
- **THEN** its line reads "Add: <change>" or "Drop: <change>"

#### Scenario: Costs of a variant
- **WHEN** an option has a variant
- **THEN** the card and the text pages show the variant's largest all-car rise on one block and its residents' detour beside its through cars, and leave out a figure the file does not carry

#### Scenario: Fold into an unpublished option
- **WHEN** the option a package folded into is not published
- **THEN** the package appears in `computed.similarity` with `intoPublished` false and on no card

### Requirement: Options are chosen for named objectives
The search SHALL choose the published options for six objectives, each a documented rule with its weights labeled assumptions: most cut-through removed, no street closures, least detour for residents, fewest changes, no turn restrictions and most cut-through removed without turn restrictions. Each objective except the last SHALL grow its own beam over the shared screening cache, finalists SHALL be pooled and rechecked together, and each option SHALL name the objectives it is the best for. Each objective SHALL apply validity, eligibility and stability inside its own pool and pick its winner from the packages that remain, before near-duplicates are grouped. A package that wins several objectives SHALL be one option with all their tags, and packages that win different objectives SHALL be separate options. The list SHALL stay one list, largest through-car removal first.

#### Scenario: One package, two objectives
- **WHEN** the same package is the best for most cut-through removed and for fewest changes
- **THEN** it appears once, with both tags

#### Scenario: Remaining places
- **WHEN** fewer options than the list size are objective winners
- **THEN** the rest are the best remaining by score that are not near-duplicates of an option already chosen and that no listed option displaces

### Requirement: Rules of the four goals
No street closures SHALL use the search score among packages that close nothing to cars. Least detour for residents SHALL choose the smallest residents' detour in seconds per trip among packages removing at least half of the most removed (an assumption). A detour difference the paired comparison cannot resolve SHALL go to the package removing more through cars, then to the one with fewer changes, then to the one with the smaller largest all-car rise on one block. Fewest changes SHALL use the search score among packages of at most two changes. Ties in the search score, and in through cars removed for the objective that ranks by them alone, SHALL go to fewer changes, then to the smaller largest all-car rise on one block, then to the earlier finalist.

#### Scenario: A closing package cannot hide the best package without closures
- **WHEN** a package with a filter removes more through cars than every package without closures
- **THEN** the best package without closures is still an option, tagged "no street closures"

#### Scenario: Lowest detour that still removes half
- **WHEN** packages remove 73%, 49%, 48% and 46% of through cars with detours of 9.5, 8.3, 4.4 and 0.2 seconds per trip, the last differing from the third on the paired seeds
- **THEN** the option tagged "least detour for residents" is the 46% package

#### Scenario: The floor holds
- **WHEN** a package removes less than half of the most removed
- **THEN** it cannot win least detour, whatever its detour

#### Scenario: Unresolved difference
- **WHEN** two packages above the floor differ in detour by less than the paired interval resolves
- **THEN** the one that removes more through cars wins, then the one with fewer changes, then the one with the smaller largest all-car rise

### Requirement: The displacement rule reads the figures as published
The displacement rule SHALL use the figures rounded as the proposals file stores them, so that applying it to a finished file drops the same options as the run that wrote it. A change to what is published SHALL change the reporting method; the method is `paired-t-5`.

#### Scenario: Reapplying the rule
- **WHEN** the rule runs on a stored file whose figures are the rounded output of a run
- **THEN** it drops the options the run dropped
