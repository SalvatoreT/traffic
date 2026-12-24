# Round 56 on 60 seeds

Seeds 1 to 20 are the baseline runs of rounds 57 to 60. Seeds 21 to 60 were run on 2026-12-24 with the published simulator (fingerprint 3142ff3a8f8d) and demand (83b9ed27ae86, cross-validation 924b3e8167b2), after the keep rule was written.

## Station rule (GEH below 5 at more than 85% of recent stations)

| Line | Needed | All 60 seeds | By sets of ten | Chance that 20 seeds meet the rule |
| --- | --- | --- | --- | --- |
| PM recent fitted | 76 of 89 | 85 | 83, 81, 85, 85, 83, 83 | 100% |
| PM recent held out | 16 of 18 | 16 | 16, 15, 16, 15, 16, 15 | 68% |
| AM recent fitted | 66 of 77 | 72 | 72, 70, 70, 71, 72, 72 | 100% |
| AM recent held out | 17 of 19 | 17 | 17, 17, 17, 17, 17, 17 | 100% |

The last column draws 20 of the 60 seeds with replacement, 2,000 times.

D16 (PM and AM), the headline shares and the whole-street traversals hold on all 60 seeds.

One PM held-out station decides that line: 60th St eastbound between Howell St and Canning St, counted 23, modeled 52.9, GEH 4.85. On seeds 1 to 20 it was 5.1, which gave 15 of 18. The two misses are Canning St southbound between 59th St and McAuley St (49 counted, 13 modeled, GEH 6.5) and McAuley St eastbound between Howell St and Canning St (12 counted, 56 modeled, GEH 7.5).

## The keep rule against itself

`scripts/self-test.ts 21 60 400`: 400 random splits of seeds 21 to 60 into 20 and 20, one side called the candidate.

| Line | Lower score on the candidate side | Rejected by the rule | Smallest drop that counts |
| --- | --- | --- | --- |
| PM recent fitted | 44% | 1.5% | 3 or 4 stations |
| PM recent held out | 16% | 0% | 2 |
| AM recent fitted | 4% | 0% | 2, sometimes 3 |
| AM recent held out | 0% | 0% | 1 |

At least one line rejects in 1.5% of splits. The old rule, which allowed no drop on either set of ten, rejected 75% of the random splits of seeds 1 to 20.

Chance of finding a planted loss, when passing stations chosen at random are moved to GEH 7 on the candidate side (134 splits):

| Stations lost | 1 | 2 | 3 | 4 | 6 |
| --- | --- | --- | --- | --- | --- |
| PM recent fitted | 7% | 22% | 43% | 57% | 93% |
| PM recent held out | 16% | 77% | 97% | 100% | 100% |
| AM recent fitted | 3% | 87% | 99% | 100% | 100% |
| AM recent held out | 92% | 100% | 100% | 100% | 100% |

The splits reuse the same 40 runs, so these shares are estimates. PM recent fitted is the weak line: with 20 seeds a side it finds a loss of three stations less than half the time.
