# Design: Pick each objective's winner before grouping variants, let a better score survive the size rule, and make the largest raw rise a criterion

## Context

`select_by_objectives` used to call `keep_pool` for every objective. `keep_pool` applied validity, stability, dominance, the simpler-package check and the Pareto-consistent listing, and then folded near-duplicates (`similar::dedupe`). `objective_winner` saw only the packages that survived the fold, so the fold's keep rule (beats on through cars, then fewer changes, then smaller rise, then published before, then earlier finalist) could choose a winner the objective's own rule would reject. The review's three findings are in `docs/reviews/proposal-ranking-2026-12-12.md`. Its examples come from Rockridge, but every rule here is generic: nothing in the code names a study area.

## Goals / Non-Goals

- Goals: each objective chooses by its own rule before any grouping. In score-ranked pools the size rule cannot reverse a better score that comes with a lower penalty. The largest raw all-car rise on one block becomes an explicit criterion. The report shows the right penalty block.
- Non-Goals: changing the score, `harm_weight`, the noise band or the screening and beam ranking. Rerunning the Rockridge search; the project lead deferred that.

## Decisions

### D1: Filter, pick, then group

`filter_pool(finals, pool, notes, rank)` applies validity, stability, dominance and the two size checks, and does no folding. `Rank` says how the pool picks its winner: `Score` (most removed, no closures, fewest changes, no turn bans), `Removal` (most removed without turn bans) or `Detour` (least detour). Each objective filters its eligible pool with its own rank and calls `objective_winner`. Tags combine on a package that wins several objectives. Packages that win different objectives stay separate options, even when they are near-duplicates.

Only then does `similar::dedupe_around(finals, winners, main_pool, other_pools)` group variants. A package from any objective's filtered pool that is similar to a winner folds into the first such winner in the published order. That keeps the old behavior where a package dominated in the main pool but kept in, for example, the least-detour pool still shows as a variant. The rest of the main pool folds among itself with the unchanged `dedupe` keep rule. Packages from other pools that resemble no winner are left as they are. Spare places come from the main pool's survivors by score, as before. The second similarity check in the spare-place loop is gone: after `dedupe_around`, survivors resemble neither a winner nor each other, so the check could never fire. Every fold is returned, including folds into options that end up unpublished, so `computed.similarity` can record `intoPublished: false` as the spec already said it would.

Rationale: the review's acceptance test. Finalist 69 (26.4%, penalty 12, score 20.4) and finalist 24 (28.5%, penalty 24, score 16.5) both reach `objective_winner`, and fewest changes picks 69. The review's own 10-seed audit (seeds 1001-1010) scored the diverter 22.9 and the filter 18.6, so a full search might still publish 24. The test checks the rule and makes no claim about which package a search would publish.

The legacy `select_options` and `select_with_folds`, which only tests use, keep filtering and then folding.

### D2: A trade between removal and the largest rise is never a near-duplicate

`similar` runs `trades_removal_for_rise` first, before the same-place, one-change and picture reasons. The trade test is unchanged: one package removes more through cars, and the other's largest all-car rise is lower by more than the rise noise, which is the paired half widths combined or `NOISE_FLOOR_VEH_H` (10 cars an hour, ASSUMPTION) when either rise has no interval. That is the noise the displacement rule already uses, now through one helper, `rise_noise`.

### D3: A strictly better score with a lower penalty survives the size checks and the churn guard

In a `Score` pool the simpler-package check and the Pareto-consistent listing do not drop a larger package that `outscores` the smaller one: its score is strictly higher (more than a 1e-9 float slack) and its penalty lower. Equal scores go to the smaller package.

The review proposed "a strictly better score" alone. Taken literally, that reverses the existing rule that a through-car gain within noise is no gain. A two-change package at 20.5% and penalty 0 would beat a one-change package at 20% and penalty 0, though `beats` cannot tell them apart (existing test `options_are_spread_and_drop_changes_within_noise`). Requiring a lower penalty separates the two cases. The review was concerned with penalty savings that the 10 cars an hour tolerance hid. A score lead built only from an unresolved through-car gain is still noise, and simplicity settles it. In the review's six cases the larger package removes less and has the lower penalty, so the rule gives the answer the review asked for in all six.

`forced` still bypasses only the simpler-package check. `FewestChanges` keeps its eligibility rule (at most two changes) and `LeastDetour` its delay comparison. Dominance needs no change: a package that dominates another on reduction and penalty already scores at least as high.

The stability rule gets the same exception (project lead, 2026-12-12, choosing among: keep the rule as is, a higher score with a lower penalty, or any higher score). A new package survives the churn guard when it outscores the published one. At the same penalty the published package stays, so the "Within noise" scenario holds.

### D4: The largest raw rise is a criterion of its own

The penalty keeps the band. The review asked to compare any policy against the current score on fixed cases before choosing a new weight, so the weight is not changed. The largest raw all-car rise on one block (`peak_rise`, as published to one decimal; the penalty stands in for fixtures without periods) enters the choice in two places:

- Retention. Stability, dominance, the simpler-package check and the consistent listing never drop a package for another whose largest rise is larger by more than the rise noise (`rise_lower`). Such a package trades some removal for a smaller peak and stays available as an alternative. It is listed if there is room and no other option displaces it.
- Ties. When the reduction, the penalty and the size are equal, the smaller largest rise dominates. In `objective_winner`, ties in score, or in removal for the removal-only and detour objectives, go to fewer changes, then the smaller largest rise, then the earlier finalist.

The fixed cases are tests in `crates/sim/tests/objectives.rs` and `explore.rs`. The Martin case keeps a 30% package with a +15 rise (half width 5) beside a 31% package with a +40.5 rise (half width 16.35), and the score still picks the 31% package. A rise only slightly smaller, within the noise, protects nothing. Equal costs go to the smaller rise. The two-block case reproduces the review's figures: penalty 8.99 on 61st and raw maximum 40.5 on Martin. A case with every increase inside its band gives penalty 0 and no penalty block.

The practical threshold (the band, and the 10 cars an hour floor) stays separate from the paired interval. Martin's rise is inside its band, yet its interval of +24.1 to +56.9 over ten pairs resolves an increase [WebTAG-M3.1, C.3.14] [NIST-Handbook]. With fewer than ten pairs the same rise reports insufficient evidence for its sign (`MIN_PAIRS`). Picking the largest rise among many blocks makes any single interval exploratory, so the selection rules use the rise intervals only as a noise allowance between two packages and never as a significance test.

Screening, the beams and the benchmark keep the score and the adjusted penalty. Screening runs one seed with no interval, and changing its ranking would change the recorded benchmark replays. The benchmark already reports `adjustedHarm` and `rawMaxIncrease` apart.

### D5: Reporting

- Finalists table: the penalty cell names the all-traffic block behind the penalty (`Final.worst`) when the penalty is positive, and reads "none past its band (0)" otherwise. It used to name the through-car penalty block next to the all-traffic amount. A new column gives the largest raw all-traffic rise with its block and paired interval.
- Check mode prints the penalty block only when the penalty is positive, adds each period's penalty and the interval of its largest raw rise, and in subset screening prints the largest raw rise beside the penalty.
- Variants carry `largestRiseVehPerHour` and `residentsDetour.secondsPerTrip`. The card and the text pages show them after the through-car figures and leave out whatever the file does not carry.
- `REPORT_METHOD` becomes `paired-t-5`, because the selection rules changed.

## Risks / Trade-offs

- Both exceptions keep packages the filters used to drop, so the pools grow. The list size and the displacement rule still bound what is published.
- Strict comparisons on the penalty make a small penalty difference decisive when it comes with a higher score. The review accepted this for the size checks, and the project lead chose it for the stability rule.
- The published Rockridge set is marked stale once the app ships `paired-t-5`. Deploy only after it has been searched and confirmed again on seeds no earlier run used. Seeds 1-3, 101-110, 401-410, 501-510, 601-610 and 701-710 were used by earlier runs, and the review used 1001-1010.

## Rockridge rerun (2026-12-13)

The laptop reran the Rockridge search at 42c5d95 with discovery seeds 1-3 and new confirmation seeds 1101-1110, then rebuilt the redistribution, results, text pages and previews. Every file carries simulator 3142ff3a8f8d129d7e2735334196b44f and method `paired-t-5`. The proposals file is 551c167b760609cc. Its packed copy and the search log are on the development branch at be0ccf5, and the report and seeds file are on main at eb495ab.

The laptop published this set itself. It committed to main and uploaded the files to R2 with `data:push --only areas/`, although `data/README.md` says the laptop does not push. The project lead approved this publish as a one-off exception (2026-12-13) and kept the rule. Seeds 1101-1110 are now used.
