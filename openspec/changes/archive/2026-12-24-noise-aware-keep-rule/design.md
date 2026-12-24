## Context

Each round scored two sets of ten seeds and compared pass counts line by line, on each set by itself. A count of stations under GEH 5 is a threshold score: a station whose GEH sits near 5 passes on one set and fails on the next. With four such lines and two sets, a candidate that is no different from the baseline is likely to lose a station somewhere.

Fifty seed runs take under three minutes on the container's four cores, so 20 seeds a side cost little.

## Decisions

Decisions 1 to 6 were settled on 2026-12-24 before the fresh seeds 21 to 60 of round 56 were scored. Rounds 56 and 60 had already been compared on seeds 1 to 20, so scoring them again describes them and does not test the rule.

1. **Pooled seeds, at least 20 a side (project lead, 2026-12-24).** A station's flow is its mean over every seed of its side. Fewer than 20 seeds on either side gives a report without a verdict.
2. **The margin is a bootstrap test, per line.** Both sides are moved to their common mean, station by station, so that only the spread between seeds is left. The test then draws a side of runs from each, with replacement, scores the two draws and takes the drop, 2,000 times [EfronTibshirani1993]. The p-value is the share of draws with a drop at least as large as the one observed, counted as (count + 1) / (resamples + 1) so that it is never zero [PhipsonSmyth2010]. Whole runs are drawn, which keeps the correlation between stations in one run.
   - Shuffling the labels of the runs [Ernst2004] was the first version and was dropped before any simulator run was scored with it. On invented data where six of 20 stations moved from 105 to 190 vehicles an hour with a spread of 10, it reported no loss. The shift itself had entered the shuffled groups and passed for noise. `tools/keep-rule.test.ts` keeps the case.
3. **A line is worse at p < 0.05, one-sided, for each line by itself (ASSUMPTION: the usual 5% level).** With four lines a candidate equal to the baseline can be rejected in up to about one round in five. No correction for the four lines is applied: a wrong rejection costs a round of computing, while a wrong adoption publishes a worse model.
4. **Pass/fail lines.** D16, D5 and the whole-street traversals keep their thresholds and are judged on the pooled seeds. The candidate loses one only when the baseline passes it.
5. **Keeping is not the same as improving.** The rule says whether a candidate is no worse. The report also says whether any line is better at the same level. A candidate that is neither worse nor better gives no reason to republish, and the project lead decides.
6. **Stations common to both sides.** Rounds may add stations or freeze a new split. A line uses the stations that both station files hold with the same count and the same side of the split, and the report says how many were left out.

Decision 7 came after the scores.

7. **Later rounds compare with 60 baseline seeds.** Round 59 passes against seeds 1 to 20 of round 56 and fails against seeds 1 to 60. Round 56's 60th St eastbound station sits at GEH 4.85 over 60 seeds and 5.06 over the first 20, so with 20 it counts as a gain for the candidate and hides a loss. The published model needs its seeds run once. The rule's minimum stays at 20 a side, and both scores of rounds 59 and 60 are in the record.

## Results

- The rule rejects round 56 against itself in 1.5% of 400 splits of its fresh seeds. The rate is under 5% because a pass count moves in whole stations.
- Round 56 meets the station rule on 60 seeds on every line, so the calibrated label needs no change. PM held out is at the minimum, 16 of 18. The 15 of 18 that seeds 1 to 20 gave came from the one station at the limit.
- Round 60 is worse than round 56 on AM recent fitted. Round 59 depends on the baseline seeds, as decision 7 says. Neither improves a line.

## Limits

- PM recent fitted has 89 stations and many near the limit. With 20 seeds a side the test finds a loss of three stations 43% of the time and of six 93%.
- When a station's flow shifts by a lot, the common mean of the two sides can land at the limit, which adds noise to the test. A larger baseline helps, because the common mean then sits near the baseline.
- The rule counts stations. It does not see a flow that moves without crossing GEH 5.
