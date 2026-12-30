# Rockridge baseline calibration record: archive, part 4

The fifty-first round, moved unchanged from `rockridge.record.md` when round 62 was recorded (2026-12-30). The forty-ninth and fiftieth rounds, moved unchanged from `rockridge.record.md` when the round 58 entry took it past the repository's 200 KB file limit (2026-12-12). The forty-eighth round and the router diagnosis for the diagonal, moved unchanged when the turn-restriction proposals were published (2026-11-22).

## Fifty-first round: route shares on simulated membership, with node ceilings (passes the keep rule on seeds 1 to 10, fails the fresh-seed confirmation, not adopted) (2026-11-19)

Passed the screen and every line of the keep rule on seeds 1 to 10. It then failed the fresh-seed confirmation on one line, the whole-street traversals (7 of 8 against the baseline's 8 of 8 on seeds 11 to 20), and the project lead decided not to adopt it (change calibration-round-51, archived). The published network 53c823f20d9165ed, demand 9cdebdabf05c4460 and cross-validation demand 2f9ae152b9bbf78e stand, and the model status stays "Not calibrated". Simulator fingerprint d45a275dd7be0713cec6a64394b7d8a9 throughout. Nothing under `data/` or `public/data/` changed apart from this record. The evidence is in `openspec/changes/archive/2026-11-20-calibration-round-51/evidence/` (laptop commits d28897d, d4b2095, 2557fc9 and 6c5ff1b, all unsigned). The numbers in the first sections come from the laptop's stop report, its pass-1 note and its final report; the search and confirmation sections come from its search and confirmation reports. The two membership files were sent as 7 gzip parts on the development branch only (6c5ff1b) and are not on main.

### What was tried

In rounds 48 to 50 the station counts took the simulator's own routes, but the observed route shares (`countFit.shares`, weight 3, the four freeway shares and the ramp via-street shares) were balanced on the static assignment's sampled routes (`tools/lib/share-targets.ts`, `routeShareTally`). The lead's hypothesis was that this mismatch is why the two southbound to-freeway shares fell in rounds 48, 49 and 50. Round 51 tests it. The select-link share constraints take simulated membership from the same `--select-od` block export as the stations: a pair's denominator is its simulated share of trips on the block, shrunk toward the static fraction with the same prior of 5 trips (an assumption, as for stations), and the numerator counts pairs whose origin ("from") or destination ("to") is a freeway node, the quantity the calibrate report scores. Ramp via-street shares stay on static routes, since nothing exports them per pair. The node ceilings are exactly round 50's (`gatePriorTotals`, scope `allNodes`, static-fit anchor, tolerance 0, weight 10, hard projection).

The change adds two sub-switches under `simulatedMembership`: `shares` and `throughTargets`. Both are off by default and the shipped config has no `gatePriorTotals` or `simulatedMembership` entry. The `throughTargets` sub-switch does nothing on the shipped data. Commit c503d84 (2026-11-17) removed `fitThrough` and `observedCorridorThroughVehPerHour` from the targets file, so the shipped config has no through-car target, and every pool reported "share blocks without a simulated trip: none; through blocks without a counted through trip: none" with no through target named. The candidate therefore tests the shares only.

The keep rule, the screen and the loop abort were unchanged from round 50 and written before any run. The warning from round 50 also stayed: stop and report if a final build offers more than 10% fewer car veh/h than the static fit (a line chosen as an assumption).

### The low-demand stop and the lead's decision (2026-11-19)

The run on the project lead's laptop session went from 4:13 to 5:40 PM PST. The loop took 3,986 s, exited 0, and ran three passes (0, 1, 2) plus the final builds. The stop rule did not fire and there was no abort. The final shipped PM build offered 24,688 car veh/h, 10.6% below the static fit's 27,609 (the line is 10%, an assumption), and the driver stopped with its warning before the screen, the validation or the ten seeds. The other three final builds were inside the line: shipped AM 92.4%, training PM 90.1%, training AM 91.5%.

The lead decided the same day to continue with the screen and the ten seeds on the saved candidate. The reasons:

- The 10% line is a stop-and-report point, not a keep-rule line. It asks for a decision and does not fail a candidate.
- Round 50 ran in full at 9.98% below the static fit (training PM 22,543 of 25,042 veh/h), so the two candidates carry practically the same volume. The comparison between them needs the same measurements, and without the ten seeds round 51 would have none.
- The keep rule and the screen are unchanged, so the shortfall cannot loosen anything.
- The shortfall is reported with the result, and adoption is the project lead's decision.

The loop was not rerun. Steps E and F (screen, validation, ten seeds) ran from 6:33 to 6:46 PM PST on the saved candidate, after the config, the fit reports from the final builds and the saved demand files were put back and their hashes checked.

### Hashes

- Baseline: network 53c823f20d9165ed, shipped demand 9cdebdabf05c4460, training demand 2f9ae152b9bbf78e. Fingerprint d45a275dd7be0713cec6a64394b7d8a9; vitest (gate-prior, node-prior, block-membership, membership-loop) 68 of 68.
- Config with the candidate entry: sha256 1080597767aac58c. `apply-candidate.py` added 2 blocks, 16 inserted lines (the runbook expected 18). The entry has `"throughTargets": true` and `"shares": true`, and `gatePriorTotals` has scope `allNodes`. The dry run was as expected.
- Candidate: network 53c823f20d9165ed (identical); shipped demand 5d6be8a70618e905; cross-validation demand 7164fa2ab08f612a; membership files shipped 74a88c864d406903 and training 7d0fdb063236304d. The stations file is identical. The membership files were left untouched from the loop through the screen.
- Pass 0 matched the baseline in both views, at mid-run and at the end.
- After the run the baseline was restored and checked: 53c823f20d9165ed, 9cdebdabf05c4460 and 2f9ae152b9bbf78e, status showing only the evidence, lock released. `validation.json` and `validation.md` were checked out again after the validation suite.

### Loop behavior

Offered car demand in veh/h, with its share of the static fit; from pass 2, the change in flow and in membership per station as a ratio to its seed standard error (flow / membership).

| Pass | Shipped PM | Shipped AM | Training PM | Training AM |
| --- | --- | --- | --- | --- |
| 0 | 27612 | 23204 | 25044 | 20584 |
| 1 | 24521 (88.8%) | 21519 (92.7%) | 22741 (90.8%) | 18984 (92.2%) |
| 2 | 24767 (89.7%); 1.78 / 1.72 | 21394 (92.2%); 1.55 / 1.41 | 22712 (90.7%); 1.67 / 1.66 | 18892 (91.8%); 1.33 / 1.60 |
| Final | 24688 (89.4%) warning | 21440 (92.4%) | 22569 (90.1%) | 18834 (91.5%) |

Every build from pass 1 carries the shares note "select-link shares take simulated membership (10 runs / 20 runs; 4 of 4 share constraints ...)". The shipped PM pass-1 figure is below the 10% line, but the warning applies only to final builds.

### Ceiling lines per build

Ceiling stations at pass 1, gate plus non-gate: shipped PM 1,991, shipped AM 2,034, training PM 1,959, training AM 2,022. Above ceiling after the projection: 0 in every build except the final shipped PM (1 gate, excess 1 veh/h), the final training PM (1 gate, excess 1) and the pass-1 training PM (1 gate, excess 1).

Offered car veh/h, static fit to final, by flow type; the volume the projection cut (gate / non-gate, veh/h); fitted stations within tolerance, before to after the projection.

| Build (final) | Through | Local | Ramp | Cut by projection | Within tolerance |
| --- | --- | --- | --- | --- | --- |
| Shipped PM | 5907 to 5021 | 10360 to 8355 | 11342 to 11313 | 173 (112 / 61) | 169 to 160 of 343 |
| Shipped AM | 3745 to 3506 | 9586 to 8172 | 9871 to 9762 | 106 (60 / 46) | 144 to 145 of 278 |
| Training PM | 2785 to 2717 | 10873 to 8479 | 11384 to 11372 | 264 (211 / 53) | 126 to 125 of 260 |
| Training AM | 2455 to 2459 | 8314 to 6585 | 9813 to 9789 | 77 (48 / 29) | 109 to 112 of 205 |

#### Non-gate trip ends

Final builds, veh/h, static fit to final. These count non-gate nodes only, split by the network's study-area flag.

| View, period | Origins inside | Origins outside | Destinations inside | Destinations outside |
| --- | --- | --- | --- | --- |
| Shipped PM | 951 to 727 | 9523 to 8040 | 734 to 451 | 7901 to 6349 |
| Shipped AM | 612 to 528 | 7488 to 6448 | 528 to 441 | 8211 to 6933 |
| Training PM | 1387 to 975 | 8768 to 7445 | 881 to 567 | 6740 to 5210 |
| Training AM | 1040 to 865 | 7095 to 5976 | 735 to 556 | 5907 to 4767 |

Every trip-end group fell in every build and none rose.

### Select-link shares by build

Percent, for the four headline freeway shares. Each cell is the fit's share on simulated membership / the fit's share on static routes, for pass 1, pass 2 and the final build, against the target. The fit balances the first number. The second is what the same flows read on the static routes that rounds 48 to 50 balanced on.

| View, period | Share | Target | Pass 1 | Pass 2 | Final |
| --- | --- | --- | --- | --- | --- |
| Shipped PM | Hillegass NB from freeway | 47 | 47 / 46 | 46 / 49 | 47 / 47 |
| Shipped PM | Colby NB from freeway | 47 | 46 / 48 | 45 / 47 | 46 / 47 |
| Shipped PM | Hillegass SB to freeway | 68 | 65 / 66 | 64 / 71 | 63 / 71 |
| Shipped PM | Colby SB to freeway | 45 | 49 / 59 | 46 / 65 | 46 / 66 |
| Shipped AM | Hillegass NB from freeway | 47 | 44 / 47 | 43 / 47 | 44 / 46 |
| Shipped AM | Colby NB from freeway | 47 | 46 / 48 | 45 / 47 | 45 / 46 |
| Shipped AM | Hillegass SB to freeway | 57 | 57 / 55 | 56 / 56 | 57 / 56 |
| Shipped AM | Colby SB to freeway | 45 | 41 / 38 | 39 / 40 | 39 / 41 |
| Training PM | Hillegass NB from freeway | 47 | 45 / 43 | 44 / 44 | 44 / 45 |
| Training PM | Colby NB from freeway | 47 | 42 / 44 | 42 / 46 | 42 / 48 |
| Training PM | Hillegass SB to freeway | 68 | 66 / 75 | 66 / 74 | 65 / 74 |
| Training PM | Colby SB to freeway | 45 | 43 / 57 | 43 / 59 | 44 / 58 |
| Training AM | Hillegass NB from freeway | 47 | 45 / 42 | 45 / 40 | 45 / 39 |
| Training AM | Colby NB from freeway | 47 | 44 / 43 | 44 / 44 | 44 / 43 |
| Training AM | Hillegass SB to freeway | 57 | 57 / 56 | 57 / 56 | 57 / 56 |
| Training AM | Colby SB to freeway | 45 | 41 / 49 | 42 / 47 | 41 / 49 |

On its own simulated membership the fit holds all four headline shares within 0 to 6 points of target in every build. On static routes the PM southbound shares read far above: Colby SB 66 against 45 and Hillegass SB 71 to 74 against 68 in the final builds. So the mismatch the lead suspected exists, and it is largest on the PM southbound shares. Whether correcting it makes the simulator deliver the target shares is what the ten seeds test (next sections).

Ramp via-street shares: 11 per period (6 onto the freeway, 5 from it), all static. The final shipped route-shares table (observed / offered / count-only fit / final), PM: College onto 16 / 32 / 24 / 18; Hillegass onto 12 / 11 / 28 / 15; Martin onto 10 / 23 / 15 / 10; Colby onto 8 / 15 / 25 / 12; Telegraph onto 8 / 14 / 12 / 9. AM: Colby onto 8 / 17 / 28 / 12; Martin from 10 / 18 / 31 / 14; College from 10 / 34 / 23 / 12. All lines are in `laptop/ceilings-and-shares-per-build.md` and `fit/rockridge.fit*.md`.

### Screen, three seeds

Baseline to candidate. PM fitted 73 to 81, PM held out 14 to 15, AM fitted 70 to 73, AM held out 14 to 15. Gridlock in the judged zone was 0. Backlog was under 2% in 3 of 3 seeds in both periods (mean and max): AM 0.53% and 0.88%; PM 1.19% and 1.51%. The screen passed.

### Keep rule, ten seeds

"Fitted" stations are in the demand fit. "Held out" stations are withheld by the frozen split and scored on the cross-validation demand. Each count is the number of stations that pass GEH on the ten-seed mean (the assessment's own Verdict table, matched by `laptop/compare51.ts`: 82, 14, 74, 15). D5 is the four headline freeway shares for Hillegass St and Colby St (within 10 points). Whole-street traversals are the eight street runs checked end to end (within GEH 5). D16 is the stability check: backlog under 2% of trips, no backlog growth, and cars cleared from gridlock in the judged zone within the limit. The baseline is the ten-seed set 60r47-base.

| Line | Line to meet | Baseline | Round 48 | Round 49 | Round 50 | Candidate | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PM fitted | 74 | 74 of 92 | 78 | 81 | 80 | 82 of 92 | pass |
| PM held out | 14 | 14 of 24 | 13 | 13 | 13 | 14 of 24 | pass |
| AM fitted | 70 | 70 of 77 | 72 | 74 | 72 | 74 of 77 | pass |
| AM held out | 14 | 14 of 19 | 15 | 14 | 15 | 15 of 19 | pass |
| D5 headline shares | 4 of 4 | 4 (mean error 4.6) | 2 (12.5) | 2 (10.6) | 2 (7.8) | 4 of 4 (mean error 4.1) | pass |
| Whole-street traversals | 8 of 8 | 8 | 8 | 7 | 8 | 8 of 8 | pass |
| D16 stability | holds | holds | fails | holds | holds | holds in every period | pass |
| Validation suite | 67 of 74 | 67 | 67 | 67 | 67 | 67 of 74 | pass |

Every line passes. Several are close:

- PM held out is exactly at its line (14 of 24).
- PM Colby St southbound whole-street: 75 modeled against 39 observed, GEH 4.8, just under the limit of 5.
- PM Hillegass Ave southbound to the freeway: 58.9 modeled against 68 observed, 9.1 points low, inside the 10-point band (95% interval 54.7 to 63.2).
- The assessment's own 85% station rule still fails for held-out stations: PM 14 of 24 (58%), AM 15 of 19 (79%). The keep rule's lines are the baseline's counts, not that rule.

D5 detail, PM headline shares, observed against modeled (candidate): Hillegass Ave northbound from the freeway 47 against 50.6 (95% interval 48.2 to 53.1); Colby St northbound from the freeway 47 against 46.5; Hillegass Ave southbound to the freeway 68 against 58.9; Colby St southbound to the freeway 45 against 42.0 (39.0 to 45.0). AM shares are 4 of 4 (mean error 4.1) and midday 4 of 4 (4.5).

D5 is not independent evidence. The shares are fit targets (weight 3), so D5 passing shows that the fit can now reach its own share targets in the simulator, which rounds 48 to 50 did not. The held-out station counts are the independent check, and they sit exactly at the line in the PM.

D16 detail. PM: backlog under 2% in 10 of 10 seeds (mean 1.11%, max 1.51%); cars cleared from gridlock in the judged zone 0.30 per hour (max 2.00 in one seed; the rule is a mean below 1). AM: 10 of 10 (mean 0.32%, max 0.88%); gridlock 0. Midday holds. Validation: 67 of 74 at fingerprint d45a275dd7be0713cec6a64394b7d8a9.

### Shares in the simulator

From `scripts/shares.cjs` run as written, PM, ten-seed means, cars per hour, baseline to candidate [training view].

| Block | All southbound trips | To the freeway | Not to the freeway | Share to the freeway |
| --- | --- | --- | --- | --- |
| Hillegass Ave SB | 209.0 to 198.0 [278.9 to 215.5] | 121.4 to 116.7 [148.8 to 140.3] | 87.6 to 81.3 [130.1 to 75.2] | 58.1% to 58.9% [53.4% to 65.2%] |
| Colby St SB | 257.6 to 200.1 [366.4 to 240.8] | 106.1 to 84.0 [102.6 to 95.5] | 151.5 to 116.1 [263.8 to 145.3] | 41.4% to 42.0% [28.0% to 39.6%] |

Colby St SB whole-street: 56.5 to 75.2 [50.2 to 84.1]; through trips on any link 126.7 to 155.0; freeway trips 112.2 to 84.3. Round 50 was 69.6.

The shares reach their targets mainly because the cars not headed to the freeway fell. The denominators shrank: all Colby St SB trips went from 257.6 to 200.1 cars per hour (57 fewer), the cars not headed to the freeway from 151.5 to 116.1, and the to-freeway cars from 106.1 to 84.0. The share rose from 41.4% to 42.0% because the cars not headed to the freeway fell by more than the to-freeway cars did.

### Reported lists

Baseline to candidate, shipped view (training view in brackets). These are reported, not conditions.

- Offered car demand totals, veh/h: PM 27612 to 24689 [25044 to 22570]; AM 23204 to 21440 [20584 to 18834].
- Five diagonal stations, PM, counted 178: simulated sum 495 to 354 [1234 to 465]; simulated over counted 2.78 to 1.99. By station, with the count: Forest St EB 183 to 107 [516 to 161] (66); McAuley St EB 83 to 65 (12); 60th St EB 76 to 64 (23); Ayala Ave NB 81 to 52 (60); Howell St SB 72 to 67 (17). AM, 4 stations, counted 110: 206 to 154 [428 to 365].
- Colby St northbound, simulated over counted: PM 0.75 to 0.81 [0.77 to 0.90]; AM 0.73 to 0.77 [0.87 to 0.78].
- Through cars in the study area, per hour: PM 729 to 800 [1019 to 931]; AM 447 to 427 [549 to 566].
- SR-24 mainline, PM: node 602 entry offered 3945 to 3940, flow 3896 to 3727, trips waiting 46 to 193 [48 to 220]; node 675 exit flow 3770 to 3736; node 1726 exit flow 710 to 679. AM: node 602 waiting 4 to 22; node 675 exit flow 3152 to 3065; node 1726 exit flow 823 to 790.
- SR-24 ramps, PM, against the target, shipped [training]: Claremont on (598) 773 to 728 [975 to 880]; Clifton off (617) 697 to 714 [943 to 887]; 52nd on (996) 968 to 937 [1054 to 1060]; 52nd off (1024) 1029 to 985; MLK on (1547) 1266 to 1428 [1014 to 1100]; MLK off (1614) 1512 to 1525; node 280 (190) 282 to 251 [532 to 667]; Telegraph on, node 701 (657) 906 to 952 [1272 to 1291]; Aileen off, node 702 (621) 724 to 731 [646 to 725]. The AM rows are in `laptop/compare.md`. The Claremont Ave on-ramp was 693 in round 50 and is 728 here, 35 cars per hour further from its count of 598. The runbook expected shares fitted on simulated membership to move it away from the count, and it did.
- Travel times inside the observed range: 7 of 12 to 6 of 12. PM Telegraph Ave southbound 335 to 397 s (range 300 to 376, too slow); PM Shattuck Ave southbound 309 s (too slow, as in the baseline at 272); AM Shattuck Ave southbound 196 s, back inside (round 50 was 218); PM College Ave northbound 269 s and southbound 228 s, inside. All rows are in `laptop/travel-times.md`.
- The 20 gates: none grew by more than 1 veh/h in any view or period. Cuts of 20 or more, offered veh/h (origin/destination where both moved): shipped PM, 184 destination 771 to 716; 288 174/150 to 83/114; 577 178/417 to 118/153; 952 171 to 143; 973 destination 1126 to 1000; 974 924 to 827. Shipped AM: 288 266 to 132; 675 destination 3159 to 3086; 943 970/455 to 927/452; 952 101 to 79; 973 destination 816 to 749; 1726 destination 818 to 789. Training PM: 577 422/356 to 283/250; 952 340 to 247; 973 destination 932 to 846; 974 1071 to 879. Training AM: 577 306 to 212; 952 146 to 97; 1398 destination 139 to 69; 1756 destination 145 to 125. Full tables are in `laptop/gates20.txt`, `laptop/gates-pm.md` and `laptop/gates-am.md`.

### Node breakdown

From `scripts/nodes.cjs` (the archived round 50 script, run as written on the saved final demand files). Change from the baseline, veh/h: local flow type shipped PM -2006 and shipped AM -1415. Non-gate origins: shipped PM inside -225, outside -1484; shipped AM inside -84, outside -1041. Non-gate destinations: shipped PM inside -283, outside -1553; shipped AM inside -87, outside -1279. The training view is in `nodes-training.md`. Non-gate trip ends fell inside and outside the study area.

### Trips waiting by gate

Trips still waiting at the end of the run, seed mean, baseline to candidate. All origins: PM 78 to 272, AM 27 to 70.

| Gate | PM baseline | PM candidate | AM baseline | AM candidate |
| --- | --- | --- | --- | --- |
| 602 | 46 | 193 | 4 | 22 |
| 183 | 14 | 0 to 1.1 | 0 to 0.2 | 0.1 |
| 1756 | 0 to 1 | 44 | 18 | 41 |
| 1398 | 0 to 1 | 5.4 to 6.0 | 0 to 0.1 | 0 |

At node 602 (the SR-24 eastbound entry) the offered volume is unchanged (3945 to 3940 in the PM) and the trips waiting still rise from 46 to 193. A gate missing from a seed's top-10 backlog table is given as a range, 0 at the low end and the tenth row at the high end (`laptop/backlog-gates.md`). No seed was rerun for these; a run is deterministic per seed.

### Reading

The shares on simulated membership did what the hypothesis said. Fitted on the simulator's own routes, the four PM headline shares reach their targets in the simulator, D5 goes from 2 of 4 to 4 of 4, and PM held out returns to 14 of 24, the baseline's count. Round 51 is the first of rounds 48 to 51 to pass every line.

The pass is a keep-rule pass and nothing stronger. The shares are fit targets, so D5 is not independent, and the held-out counts are at the line with the 85% station rule still failing. The shipped PM final build offers 89.4% of the static fit and the shipped AM 92.4% (round 50: 90.4% and 92.4%), and every non-gate trip-end group falls in every build. The southbound shares reach target through a smaller denominator. Trips waiting at the SR-24 eastbound entry gate rise as in rounds 48 to 50, travel times inside the observed range go from 7 of 12 to 6 of 12, and the Claremont Ave on-ramp ends at 728 against 598 counted.

### Staged proposal search

The lead asked on 2026-11-19 for the proposal search to run on the candidate, in the same shape as the published search-c5, with the outputs staged. Nothing was published: no `data:redistribution`, `data:results`, `data:llms`, `data:previews` or `data:push` ran, and nothing was written to `data/proposals` or `public/data/rockridge.proposals.json` (388c91f025dafd55 before and after). The evidence is in `evidence/search/` (laptop commit 2557fc9).

Run: config 1080597767aac58c; hashes 53c823f20d9165ed, 5d6be8a70618e905, 7164fa2ab08f612a, 74a88c864d406903, 7d0fdb063236304d; fingerprint d45a275dd7be0713cec6a64394b7d8a9; stations identical; code d4b2095. The flags were search-c5's. `--out` was seeded with the search-c5 output (3822705a26ca879d) and `--known` was a copy of `data/proposals/rockridge.seeds.json` (fbcf6d37a7e8cad3). Explore took 4903 s (search-c5 took 5384 s) and exited 0. The restore (`npm run data`) gave back 53c823f20d9165ed, 9cdebdabf05c4460 and 2f9ae152b9bbf78e with a clean status.

Baseline through cars per hour, mean over confirmation seeds 101 to 110, candidate against the published search-c5 set:

| Period | Candidate | search-c5 |
| --- | --- | --- |
| PM peak | 806.9 | 709.2 |
| AM peak | 414.0 | 429.1 |
| Midday | 386.8 | 386.8 |
| Mean | 535.9 | 508.4 |

Midday demand is byte-identical to the baseline's, so packages with the same changes match search-c5 exactly at midday. The candidate's gate-to-gate (through-type) demand is lower than the static fit's (PM 5021 against 5908 cars an hour, AM 3506 against 3745), yet the simulated PM through count on side streets rose by 98 cars an hour.

The six options. Format: change in through cars per hour on the confirmation seeds, mean [95% interval] (range over the ten seeds), for PM peak, AM peak and midday, then the overall change. MF is a modal filter, DD a diagonal diverter.

- p1 (no goal; seed 2026-11-18; same as search-c5 p1): MF 63rd St at Colby St, MF 63rd St at Hillegass Ave, MF Colby St at McAuley St, DD 62nd St at Hillegass Ave, MF Ayala Ave at Martin St, MF Forest St at Ayala Ave. PM -583.1 [-605.6, -560.6] (-628 to -528); AM -324.3 [-339.9, -308.7] (-358 to -286); midday -293.2 [-308.1, -278.3] (-319 to -255). Overall -400.2 [-409.0, -391.4], -74.7%.
- p2 (most removed; new, found by this search): MF 63rd St at Colby St, MF North St at Colby St, DD 63rd St at Hillegass Ave, one-way southbound Colby St from Claremont Ave/Forest St to McAuley St, MF Ayala Ave at Martin St, MF Forest St at Ayala Ave. PM -484.1 [-504.0, -464.2] (-555 to -456); AM -300.2 [-314.1, -286.3] (-325 to -269); midday -277.4 [-291.3, -263.5] (-308 to -239). Overall -353.9 [-361.2, -346.6], -66.0%.
- p3 (no goal; seed; same as search-c5 p3): MF 63rd St at Colby St, MF 63rd St at Hillegass Ave, DD 62nd St at Hillegass Ave, MF Ayala Ave at Martin St, one-way westbound Forest St. PM -435.8 [-465.9, -405.7] (-520 to -388); AM -257.4 [-271.3, -243.5] (-284 to -214); midday -256.2 [-266.7, -245.7] (-279 to -235). Overall -316.5 [-327.5, -305.5], -59.1%.
- p4 (least detour; seed 2026-11-18, new to the published set): MF 63rd St at Colby St, MF on 63rd St at Hillegass Ave, MF 62nd St at Hillegass Ave, DD Canning St at McAuley St, all-way stops at 60th St/Howell St and 58th St/Hermann St. PM -346.0 [-372.2, -319.8] (-385 to -285); AM -214.6 [-228.6, -200.6] (-234 to -170); midday -217.5 [-230.3, -204.7] (-243 to -193). Overall -259.4 [-269.3, -249.5], -48.4%. Detour 3.0 s per trip.
- p5 (no closures; same as search-c5 p4): five one-way streets plus the Colby Slow Street. PM -295.3 [-329.8, -260.8] (-353 to -207); AM -157.9 [-166.3, -149.5] (-176 to -139); midday -182.3 [-193.5, -171.1] (-210 to -163). Overall -211.8 [-224.1, -199.6], -39.5%.
- p6 (fewest changes; new): MF 63rd St at Colby St, DD 63rd St at Hillegass Ave. PM -243.2 [-274.7, -211.7] (-289 to -142); AM -165.0 [-171.9, -158.0] (-177 to -148); midday -168.6 [-182.1, -155.1] (-200 to -134). Overall -192.3 [-203.6, -181.0], -35.9%.

References: earlier-62nd-diverters, overall -63.2 [-75.3, -51.1], -11.8%; colby-hillegass-slow-streets, overall -93.1 [-107.0, -79.1], -17.4%.

Displacement. The rule dropped no option, here or in search-c5. The largest all-car rise on one block, PM / AM / midday, cars an hour: p1 +200.7 / +116.1 / +78.0, all on 60th St between Claremont Ave/Hillegass Ave and Colby St (search-c5 p1: +207.5 / +124.9 / +78.0); p2 +113.9 / +52.9 / +58.0 on the same block; p3 +78.2 / +62.5 / +52.0; p4 +70.9 / +53.0 / +47.7; p5 +62.0 / +28.6 / +21.5; p6 +71.7 / +50.3 / +43.7. Through-car blocks with a resolved rise: p1 15, p2 11, p3 18, p4 26, p5 8, p6 36. The finalist screens rejected 8 packages: 7 for unroutable trips and 1 for cars cleared from gridlock (18 against 6). Search-c5 rejected 8, all for unroutable trips.

Compared with search-c5. Unchanged: p1, p3, the no-closures option (search-c5 p4, now p5) and both references. The winners changed for the most-removed, least-detour and fewest-changes goals. The most-removed winner is the new p2, and search-c5 p2 is now a same-picture variant on p2 (distance 0.09). The fewest-changes winner is the new p6, which uses a DD at 63rd St/Hillegass Ave where search-c5 p6 used an MF; search-c5 p6 is listed on p6 as a same-places variant. The least-detour winner is p4, which replaces search-c5 p5; in search-c5, p4 was finalist 21 and was dominated. Dropped: search-c5 p5 (DD 63rd St/Hillegass Ave, MF 63rd St/Colby St, Colby Slow Street).

On the least-detour change, search-c5 p5 is finalist 26 in this run. On the discovery seeds it added 1.7 s per trip at -40.3%, against p4's 3.5 s. It was folded into finalist 10 (three MFs, 4.3 s per trip, same picture), and finalist 10 was not chosen. So the fold step, not the detour comparison, removed it. That may be expected under the rules, since with 3 seeds there is no interval. It is noted in case the fold should keep the lower-detour member for this goal.

### Fresh-seed confirmation

The rule was written by the lead on 2026-11-19, before the run: on seeds 11 to 20 the candidate must be no worse than the baseline on every keep-rule line computed on the same seeds. It confirms on independent seeds and leaves the keep rule in place. The evidence is in `evidence/confirm/` (laptop commit 6c5ff1b).

Mode: `tools/assess.ts` in verdict mode for a non-published set (`--suffix`, no `--diagnostic`, `--publish` or `--noise`), seeds 11 to 20, all three periods, `--jobs 12`. Baseline: suffix r51-confirm-base, config 505dd0f032fc7ae8, hashes 53c823f20d9165ed, 9cdebdabf05c4460, 2f9ae152b9bbf78e, 155 s. Candidate: suffix r51-confirm, config 1080597767aac58c, hashes 53c823f20d9165ed, 5d6be8a70618e905, 7164fa2ab08f612a, membership 74a88c864d406903 and 7d0fdb063236304d, stations identical, 148 s. Both exited 0 on fingerprint d45a275dd7be0713cec6a64394b7d8a9. The baseline was restored afterwards and its three hashes checked. Station sets were identical in every column (92 fitted and 24 held out in the PM peak, 77 and 19 in the AM peak).

| Line | Line to meet | Baseline, seeds 1-10 | Candidate, seeds 1-10 | Baseline, seeds 11-20 | Candidate, seeds 11-20 | Candidate no worse on seeds 11-20? |
| --- | --- | --- | --- | --- | --- | --- |
| PM fitted | 74 | 74 of 92 | 82 of 92 | 75 of 92 | 82 of 92 | yes |
| PM held out | 14 | 14 of 24 | 14 of 24 | 13 of 24 | 14 of 24 | yes |
| AM fitted | 70 | 70 of 77 | 74 of 77 | 71 of 77 | 74 of 77 | yes |
| AM held out | 14 | 14 of 19 | 15 of 19 | 13 of 19 | 16 of 19 | yes |
| D5 PM headline shares, within 10 points | 4 of 4 | 4 of 4 (mean error 4.6) | 4 of 4 (4.1) | 4 of 4 (5.2) | 4 of 4 (3.9) | yes |
| Whole-street traversals (GEH < 5) | 8 of 8 | 8 of 8 | 8 of 8 | 8 of 8 | 7 of 8 | NO |
| D16, AM / midday / PM | holds | holds | holds | holds | holds | yes |

Result: the confirmation does not hold, on one line. The whole-street traversals are 7 of 8 for the candidate against 8 of 8 for the baseline. The failing traversal is PM Colby St southbound: 78 cars an hour modeled (standard error 4.4) against 39 counted, GEH 5.0. The baseline on the same seeds is 58 (standard error 3.5), GEH 2.8. On seeds 1 to 10 the candidate was 75 (GEH 4.8) against the baseline's 57 (GEH 2.5), so the line was already close in round 51's own pass. In the select-link table the candidate's seeds 11 to 20 figure is 78 with a 95% interval of 68 to 88. Every other line holds or improves. The other whole-street rows on the candidate's seeds 11 to 20 have GEH 1.4 (AM Hillegass Ave NB), 2.6 (AM Colby St NB), 0.2 (AM Hillegass Ave SB), 2.5 (AM Colby St SB), 1.6 (PM Hillegass Ave NB), 2.0 (PM Colby St NB) and 0.4 (PM Hillegass Ave SB).

The baseline itself is below the keep-rule line on these seeds for PM held out (13 against a line of 14) and AM held out (13 against 14).

Watched lines, baseline against candidate on seeds 11 to 20:

- PM Hillegass Ave southbound to the freeway share (target 68): 58.5 [55.7, 61.3], 9.5 points low, against 58.1 [55.5, 60.6], 9.9 points low (seeds 1 to 10: 58.1 against 58.9). Both are inside the 10-point band.
- AM Hillegass Ave southbound to the freeway share (target 57): +1.7 points against -1.9 points (seeds 1 to 10: +0.5 against -4.6).
- PM backlog (under 2% in every seed, mean / max): 0.25% / 0.75% against 0.99% / 1.47% (seeds 1 to 10: 0.28% / 0.49% against 1.11% / 1.51%). AM: 0.18% / 0.37% against 0.39% / 0.81%.
- Cars cleared from gridlock near the area, mean per hour (max): PM 0 (0) against 0.1 (1); AM 0 (0) against 0.1 (1). Midday 0 in both.

The two membership files that rebuild the candidate demand were sent as 7 gzip parts, each at most 190,000 bytes, with a SHA256SUMS list, in the same laptop commit 6c5ff1b on the development branch. They are not on main. Both reassembled to the recorded hashes (74a88c864d406903 and 7d0fdb063236304d) when checked.

### Decisions of the project lead (2026-11-19)

- Before the confirmation: publish round 51 only if the fresh-seed check holds. Otherwise record it and come back to it.
- After the check failed: do not adopt it, and keep the published model. The next step is to fit the counted whole-street traversals on the simulator's routes, on top of round 51. They then stop being an independent check, as the route shares did in round 51. The held-out station counts stay independent.

Correction (2026-11-20, added by the lead; the decision above stands as the project lead made it): the question card said the whole-street counts would be added as fit targets and would stop being an independent check. That premise was wrong, and the lead told the project lead so in the same conversation. The four whole-street route stations (`count route 2591>2605`, `2606>2592`, `2676>2670`, `2669>2675`) are already fit targets, with weight `routeWeight` 1.0, in the shipped view and so in the published model, and in rounds 48 to 51 they took simulated membership. The frozen split withholds them from the training view only. Round 51's fit ends at 67 cars an hour for PM Colby Street SB against 39 counted, while the seven counted blocks want 139 to 170 and end at 106 to 132, so the counts conflict inside the fit and the blocks win. Round 52 starts from that reading.

### Verdict

Passed the screen and every line of the keep rule on seeds 1 to 10 (82, 14, 74, 15, D5 4 of 4, whole-street 8 of 8, D16 holds, validation 67 of 74), with the low-demand shortfall reported. It failed the fresh-seed confirmation on seeds 11 to 20 on one line, the whole-street traversals (7 of 8 against the baseline's 8 of 8; PM Colby St southbound 78 against 39 counted, GEH 5.0). Not adopted, by the project lead's decision. The code stays on main with the switches off, the shipped config has neither `gatePriorTotals` nor `simulatedMembership`, and the published data (network 53c823f20d9165ed, demand 9cdebdabf05c4460) are unchanged. The model status stays "Not calibrated". The change is archived.

### Next lead

Fit the counted whole-street traversals on the simulator's routes, on top of round 51. They stop being an independent check, as the route shares did. The held-out station counts stay independent.

## Fiftieth round: simulated membership with ceilings on every origin and destination node (not adopted) (2026-11-19)

Fails the keep rule, not adopted (change calibration-round-50, archived). The published network 53c823f20d9165ed, demand 9cdebdabf05c4460 and cross-validation demand 2f9ae152b9bbf78e stand. Simulator fingerprint d45a275dd7be0713cec6a64394b7d8a9 throughout. Nothing under `data/` or `public/data/` changed apart from this record. The evidence is in `openspec/changes/archive/2026-11-19-calibration-round-50/evidence/` (laptop commit b3f4dd0), and the numbers below come from the laptop's final report and its pass-1 note.

### What was tried

Round 49 put ceilings on uncounted gate totals. Those ceilings held: no gate grew and D16 held. The fit then turned 20 to 26% of through demand into local demand, and the laptop's breakdown put none of that growth at a study-area node. It sat at non-gate nodes outside the study area. Round 50 extends the same mechanism with a scope option, `countFit.gatePriorTotals.scope: "allNodes"`, so that every node that is an origin or a destination of any car flow gets a ceiling per direction, not only gates. The settings are the static-fit anchor, tolerance 0, weight 10 (an assumption) and the hard projection. With simulated membership in use, the fit may move trips among pairs but may not add trip ends at any node. The ceilings apply only when simulated membership is in use, so pass 0 reproduces the baseline. The code is in `tools/lib/demand-fit.ts` and `tools/build-demand.ts`, with tests in `tools/node-prior.test.ts`. It is off by default: a missing scope means `gates` (round 49), and the shipped config has no `gatePriorTotals` or `simulatedMembership` entry.

The keep rule, the screen and the loop abort were unchanged from round 49 and written before any run. One line was added: the runbook says to stop and report if, after a final build, offered car demand in any view and period is more than 10% below the static fit (an assumption; with every node capped the fit can only cut, and a large cut would mean it is trading volume for fit). The warning did not fire. The lowest final build was training PM at 90.0% (22,543 of 25,042 veh/h, 9.98% below), just inside the line.

The run was on the project lead's laptop session on 2026-11-19, from 1:58 to 3:29 PM Pacific. The loop took 3,990 s, exited 0, and ran three passes (0, 1, 2) plus the final builds. The stop rule did not fire and the abort did not fire. The config was restored afterward and gave the baseline hashes again.

### Hashes

- Baseline: network 53c823f20d9165ed, shipped demand 9cdebdabf05c4460, training demand 2f9ae152b9bbf78e. Fingerprint d45a275dd7be0713cec6a64394b7d8a9; vitest 36 of 36.
- Config with the two entries: 7b25783c0235de10 (`apply-candidate.py` added 2 blocks, 14 lines). Dry run as expected: 337, 272, 256 and 201 stations selected (shipped PM and AM, training PM and AM), with 91, 87 and 77 stations withheld by the split (shipped, training PM, training AM).
- Candidate: network 53c823f20d9165ed (identical); shipped demand 0a589118e2ef6719; training demand 26f4b0bd65c74a3c; membership files shipped 994662b2f7280647, training 2854ebafc745f58d. The stations file is identical.
- Pass 0 matched the baseline in both views, at mid-run and at the end (both pass-0 fit reports say "No simulated membership file").
- After the run the restore build gave 53c823f20d9165ed, 9cdebdabf05c4460 and 2f9ae152b9bbf78e, with a clean status.

### Loop behavior

Stations with pairs: shipped PM 335 (passes 0 and 1) and 336 (pass 2), shipped AM 271 of 272, training all. Zero hits: shipped PM sr24-clifton-claremont (passes 0 and 1) and telegraph-51st; shipped AM telegraph-51st. No station lacked an export.

Per pass: offered car demand in veh/h, with its share of the static fit; from pass 1, the change in flow and in membership per station as a ratio to its seed standard error (flow / membership).

| Pass | Shipped PM | Shipped AM | Training PM | Training AM |
| --- | --- | --- | --- | --- |
| 0 | 27612 | 23204 | 25044 | 20584 |
| 1 | 24551 (88.9%); 3.69 / 3.28 | 21528 (92.8%); 4.40 / 2.48 | 22798 (91.0%); 3.88 / 3.01 | 18989 (92.3%); 3.79 / 2.69 |
| 2 | 25018 (90.6%); 1.83 / 1.94 | 21450 (92.4%); 3.08 / 1.35 | 22719 (90.7%); 1.58 / 1.67 | 18874 (91.7%); 1.92 / 1.62 |
| Final | 24953 (90.4%) | 21428 (92.4%) | 22543 (90.0%) | 18895 (91.8%) |

The shipped PM pass-1 figure is below the 10% line, but the warning applies only to final builds.

### Ceiling lines per build

Ceiling stations, gate plus non-gate: shipped PM 1,991 (216 + 1,775), shipped AM 2,034 (217 + 1,817), training PM 1,959 (222 + 1,737), training AM 2,022 (223 + 1,799). Above ceiling after the projection, and the excess, were 0 in every build except the final training PM: 1 gate above, excess 1 veh/h.

Offered car veh/h, static fit to final, by flow type (through, local, ramp); the volume the projection cut (gate / non-gate, veh/h); fitted stations within tolerance, before to after the projection.

Shipped:

| Build | Through | Local | Ramp | Cut by projection | Within tolerance |
| --- | --- | --- | --- | --- | --- |
| PM pass 1 | 5907 to 4943 | 10360 to 8283 | 11342 to 11324 | 66 / 40 | 186 to 187 of 343 |
| PM pass 2 | 5907 to 5209 | 10360 to 8495 | 11342 to 11312 | 105 / 66 | 165 to 159 |
| PM final | 5907 to 5049 | 10360 to 8596 | 11342 to 11309 | 112 / 69 | 172 to 167 |
| AM pass 1 | 3745 to 3558 | 9586 to 8208 | 9871 to 9761 | 44 / 34 | 154 to 150 of 278 |
| AM pass 2 | 3745 to 3546 | 9586 to 8154 | 9871 to 9749 | 54 / 47 | 144 to 144 |
| AM final | 3745 to 3482 | 9586 to 8215 | 9871 to 9731 | 61 / 50 | 143 to 143 |

Training:

| Build | Through | Local | Ramp | Cut by projection | Within tolerance |
| --- | --- | --- | --- | --- | --- |
| PM pass 1 | 2785 to 2809 | 10873 to 8612 | 11384 to 11375 | 141 / 37 | 146 to 146 of 260 |
| PM pass 2 | 2785 to 2851 | 10873 to 8493 | 11384 to 11374 | 190 / 45 | 133 to 132 |
| PM final | 2785 to 2744 | 10873 to 8425 | 11384 to 11373 | 209 / 47 | 132 to 126 |
| AM pass 1 | 2455 to 2526 | 8314 to 6673 | 9813 to 9789 | 69 / 27 | 124 to 126 of 205 |
| AM pass 2 | 2455 to 2441 | 8314 to 6631 | 9813 to 9800 | 53 / 30 | 113 to 113 |
| AM final | 2455 to 2436 | 8314 to 6666 | 9813 to 9793 | 62 / 30 | 114 to 113 |

For comparison, round 49's shipped PM pass 1 was 200 to 198 of 343 within tolerance. The training through type rose in passes 1 and 2 (PM up to 2,851, AM up to 2,526) and ended below the static fit. The worst five nodes per build are in `laptop/ceilings-per-build.md`; node 602 entering (the SR-24 eastbound entry) is first in most PM builds, with 112 veh/h cut from gates in the shipped final. Nodes 577 and 974 also lose large totals.

#### Non-gate trip ends

Final builds, veh/h, static fit to final. These count non-gate nodes only, split by the network's study-area flag.

| View, period | Origins inside | Origins outside | Destinations inside | Destinations outside |
| --- | --- | --- | --- | --- |
| Shipped PM | 951 to 743 | 9523 to 8202 | 734 to 445 | 7901 to 6434 |
| Shipped AM | 612 to 529 | 7488 to 6455 | 528 to 439 | 8211 to 6963 |
| Training PM | 1387 to 1005 | 8768 to 7388 | 881 to 565 | 6740 to 5222 |
| Training AM | 1040 to 866 | 7095 to 6051 | 735 to 561 | 5907 to 4799 |

Every trip-end group fell in every build and none rose.

### Screen, three seeds

Baseline to candidate. PM fitted 73 to 80 of 92, PM held out 14 to 13 of 24, AM fitted 70 to 70 of 77, AM held out 14 to 15 of 19. Gridlock in the judged zone was 0. Backlog was under 2% in 3 of 3 seeds in both periods (mean and max): AM 0.42% and 0.73%; PM 1.08% and 1.28%. The screen passed.

### Keep rule, ten seeds

"Fitted" stations are in the demand fit. "Held out" stations are withheld by the frozen split and scored on the cross-validation demand. Each count is the number of stations that pass GEH on the ten-seed mean. D5 is the four headline freeway shares for Hillegass St and Colby St (within 10 points). Whole-street traversals are the eight street runs checked end to end (within GEH 5). D16 is the stability check: backlog under 2% of trips, no backlog growth, and cars cleared from gridlock in the judged zone within the limit. The baseline is the ten-seed set 60r47-base.

| Line | Line to meet | Baseline | Round 48 | Round 49 | Candidate | Result |
| --- | --- | --- | --- | --- | --- | --- |
| PM fitted | 74 | 74 of 92 | 78 | 81 | 80 of 92 | pass |
| PM held out | 14 | 14 of 24 | 13 | 13 | 13 of 24 | fail |
| AM fitted | 70 | 70 of 77 | 72 | 74 | 72 of 77 | pass |
| AM held out | 14 | 14 of 19 | 15 | 14 | 15 of 19 | pass |
| D5 headline shares | 4 of 4 | 4 (mean error 4.6) | 2 (12.5) | 2 (10.6) | 2 of 4 (mean error 7.8) | fail |
| Whole-street traversals | 8 of 8 | 8 | 8 | 7 | 8 of 8 | pass |
| D16 stability | holds | holds | fails | holds | holds | pass |
| Validation suite | 67 of 74 | 67 | 67 | 67 | 67 of 74 | pass |

D5 detail, PM headline shares, observed against modeled (candidate): Hillegass St northbound from the freeway 47 against 50.6 (ok); Colby St northbound from the freeway 47 against 46.3 (ok); Hillegass St southbound to the freeway 68 against 51.3 (-16.7, fails); Colby St southbound to the freeway 45 against 34.7 (-10.3, just outside the 10-point band, fails).

Whole-street: PM Colby St southbound, modeled 70 veh/h against 39 observed, GEH 4.2, inside the line (round 49 was 81, GEH 5.5).

D16 detail. PM: backlog under 2% in 10 of 10 seeds (mean 1.11%, max 1.38%); cars cleared from gridlock in the judged zone 0.00 per hour. AM: 10 of 10 (mean 0.37%, max 0.73%). Midday holds.

### Reported lists

Baseline to candidate, shipped view (training view in brackets). These are reported, not conditions.

- Offered car demand totals, veh/h: PM 27612 to 24954 [25044 to 22543]; AM 23204 to 21428 [20584 to 18896].
- Five diagonal stations, PM, counted 178: simulated sum 495 to 357 [1234 to 464]; simulated over counted 2.78 to 2.01 [6.93 to 2.61]. By station, with the count: Forest St EB 183 to 115 (66); McAuley St EB 83 to 62 (12); 60th St EB 76 to 62 (23); Ayala Ave NB 81 to 52 (60); Howell St SB 72 to 68 (17). AM, counted 110: 206 to 171 [428 to 365].
- Colby St northbound, simulated over counted: PM 0.75 to 0.81 [0.77 to 0.92]; AM 0.73 to 0.77 [0.87 to 0.82].
- Through cars in the study area, per hour: PM 729 to 796 [1019 to 905]; AM 447 to 447 [549 to 559].
- SR-24 mainline, PM: node 602 entry offered 3945 to 3940, flow 3896 to 3742, trips waiting 46 to 192 [48 to 208]; node 1719 unchanged; node 675 exit flow 3770 to 3730; node 1726 exit flow 710 to 681. AM: node 602 waiting 4 to 24; node 675 exit flow 3152 to 3088; node 1726 exit flow 823 to 753.
- SR-24 ramps, PM, against the target, shipped [training]: Claremont on (598) 773 to 693 [975 to 873]; Clifton off (617) 697 to 715 [943 to 881]; 52nd on (996) 968 to 906 [1054 to 1040]; 52nd off (1024) 1029 to 1001; MLK on (1547) 1266 to 1470 [1014 to 1152]; MLK off (1614) 1512 to 1527; node 280 (190) 282 to 249 [532 to 639]; Telegraph on, node 701 (657) 906 to 983 [1272 to 1307]; Aileen off, node 702 (621) 724 to 730 [646 to 766]. The AM rows are in `laptop/compare.md`.
- Travel times inside the observed range: 7 of 12 to 5 of 12. PM Telegraph Ave southbound 335 to 411 s (range 300 to 376, now too slow); AM Shattuck Ave southbound 176 to 218 s (range 147 to 201, now too slow); PM College Ave northbound 282 s and southbound 220 s, still inside. All rows are in `laptop/travel-times.md`.
- The 20 gates: none grew by more than 1 veh/h in any view or period. The largest cuts, offered veh/h (origin/destination where both moved): shipped PM, 288 174/150 to 82/127; 577 178/417 to 152/147; 974 924 to 836; 973 destination 1126 to 1051; 943 1194/990 to 1175/942; 184 destination 771 to 744. Shipped AM: 288 266 to 163; 952 101 to 69; 1726 destination 818 to 750; 675 destination 3159 to 3092; 973 destination 816 to 773. Training PM: 577 422/356 to 229/229; 974 1071 to 874. Training AM: 577 306 to 197; 1398 destination 139 to 89. Full tables are in `laptop/gates20.txt`, `laptop/gates-pm.md` and `laptop/gates-am.md`.

### Node breakdown

From `scripts/nodes.cjs`, run as written on the saved copies of the final demand files (`target/r50/demand.cand*.json`), since the restore had already run. Change from the baseline, veh/h:

- Local flow type: shipped PM -1765, shipped AM -1372, training PM -2448, training AM -1648.
- Non-gate origins: shipped PM inside -208, outside -1321; shipped AM inside -83, outside -1033.
- Non-gate destinations: shipped PM inside -289, outside -1468; shipped AM inside -89, outside -1249.
- No non-gate node gained: the top-15 gain lists are all +0.
- Local flows by their ends, shipped PM: gate to outside -834; outside to gate -617; outside to outside -216; inside to outside -48; gate to inside -37; outside to inside -36; inside to inside -1; inside to gate +24, the only group that rose.
- Local flows by their ends, shipped AM, all groups fell: outside to gate -567; gate to outside -422; outside to outside -278; inside to gate -35; inside to outside -29; outside to inside -23; gate to inside -17; inside to inside 0.

### Shares

From `scripts/shares.cjs`, PM, ten-seed means, cars per hour, baseline to candidate [training].

| Block | All southbound trips | To the freeway | Not to the freeway | Share to the freeway |
| --- | --- | --- | --- | --- |
| Hillegass St SB | 209.0 to 204.6 [278.9 to 206.0] | 121.4 to 105.3 [148.8 to 119.1] | 87.6 to 99.3 | 58.1% to 51.3% |
| Colby St SB | 257.6 to 222.2 [366.4 to 236.5] | 106.1 to 77.1 [102.6 to 83.3] | 151.5 to 145.1 | 41.4% to 34.7% |

Colby St SB whole-street: 56.5 to 69.6 [50.2 to 62.5]; through trips on any link 126.7 to 152.2; freeway trips 112.2 to 77.3. On Colby St SB the to-freeway cars fell further than in round 49 (83.1 there), while the cars not headed to the freeway stayed level.

### Trips waiting by gate

Trips still waiting at the end of the run, seed mean, baseline to candidate. All origins: PM 78 to 276, AM 27 to 79.

| Gate | PM baseline | PM candidate | AM baseline | AM candidate |
| --- | --- | --- | --- | --- |
| 602 | 46 | 192 | 4 | 24 |
| 183 | 14 | 0 to 1.4 | 0 to 0.2 | 0 |
| 1756 | 0 to 1 | 48 | 18 | 50 |
| 1398 | 0 to 1 | 5.5 to 6.2 | 0 to 0.1 | 0.1 |

A gate missing from a seed's top-10 backlog table is given as a range, 0 at the low end and the tenth row at the high end (`laptop/backlog-gates.md`). No seed was rerun for these; a run is deterministic per seed.

### Reading (the lead's reading, 2026-11-19)

The node ceilings did what they were for. No trip end grew anywhere. Colby St southbound whole-street is back inside the line at 70 against 39 observed, the diagonal fell from 495 to 357 against 178 counted, and D16 holds. The cost is 8 to 10% of offered car demand.

Three rounds in a row (48, 49 and 50) end with PM held out at 13 of 24 and D5 at 2 of 4, with the two southbound to-freeway shares low, whatever is done to totals. In all three, the to-freeway cars on Colby St southbound fall (106.1 to 77.1 here), the Claremont Ave on-ramp moves toward its count (773 to 693, counted 598), and trips waiting at the SR-24 eastbound entry gate rise with unchanged offered volume (46 to 192).

The observed route shares are themselves fit targets (`countFit.shares`, and the through-car targets of round 39). In the round 48 to 50 candidates the observed route shares were balanced on the static assignment's sampled routes (`tools/lib/share-targets.ts`, `routeShareTally`; it never reads the simulated membership), and the through-car targets kept static membership because the loop writes no hits for them (round 48 design D12). The stations that `calibrate --select-od` exports took simulated membership; gate totals, the four training-only ramp stand-ins, stations with zero simulated hits, midday and pass 0 stayed static. So the fit balanced the shares on routes the simulator does not use. That this mismatch is why the two southbound to-freeway shares fall is the lead's hypothesis, not a finding. Nothing in this run tests it.

### Verdict

Fails the keep rule on two lines: PM held out 13 of 24 (line 14) and D5 headline shares 2 of 4 (line 4 of 4). Whole-street traversals are 8 of 8 and D16 holds. Not adopted. The code stays on main with the switch off, and the shipped config has no `gatePriorTotals` or `simulatedMembership` entry. The published data are unchanged. The change is archived with its evidence.

### Next lead

Give the select-link share constraints and the through-car targets simulated membership from the same `--select-od` block export, inside the loop with the node ceilings. Ramp via-street shares stay static: nothing exports them per pair.

## Forty-ninth round: simulated membership with ceilings on uncounted gate totals (not adopted) (2026-11-19)

Fails the keep rule, not adopted (change calibration-round-49, archived). The published network 53c823f20d9165ed, demand 9cdebdabf05c4460 and cross-validation demand 2f9ae152b9bbf78e stand. Simulator fingerprint d45a275dd7be0713cec6a64394b7d8a9 throughout. Nothing under `data/` or `public/data/` changed apart from this record. The evidence is in `openspec/changes/archive/2026-11-19-calibration-round-49/evidence/` (laptop commits ed7cb9e and ce4139e), and the numbers below come from the laptop's report and its two notes during the run.

### What was tried

Round 48 ran the simulated-membership loop, and its fit added 1,200 to 2,100 veh/h of car demand at gates with no count. That demand queued at the SR-24 eastbound entry and the Claremont gates and failed D16. Round 49 ran the same loop with a ceiling on each uncounted gate direction. The switch is `countFit.gatePriorTotals` (`tools/lib/demand-fit.ts`, `tools/lib/fit-counts.ts`, `tools/build-demand.ts`). It is absent from the shipped config, so it is off by default, as is `simulatedMembership`. The keep rule, the screen and the loop abort were written before any run.

- First design: the ceiling was each gate's own total before the fit, plus 10%. Container builds showed that anchor sits above what the static fit gives (SR-24 eastbound entry, node 602, PM: 3,945 final in the baseline against a ceiling of 5,139, where round 48 had reached 4,114). The ceiling stations also made the flows at uncovered gates count as touching a count, so those flows escaped the median rule and regrew (the training view rose 5.2% in the PM). The project lead moved the anchor to the static fit.
- Final design: with simulated membership in use, the fit first runs as the baseline does and takes each uncovered gate direction's car total from that result. It then runs again with simulated membership and a ceiling station per direction at that total (tolerance 0). The ceiling's weight is 10 (five times the ramp weight), an assumption. With no membership file in use (pass 0, midday) no ceilings apply, so pass 0 reproduces the baseline.
- Hard projection: in a check with made-up membership, the soft ceiling at weight 10 left node 602 at 4,165 against a ceiling of 3,944 (+5.6%). After the fit converges, the fit now scales down any ceiling gate direction still more than 0.1% over its ceiling, alternating over origin and destination sides, so each ends at its ceiling.
- Loop abort: after each build from pass 1, the driver stops if offered car demand in any view and period exceeds the static fit's by more than 3% (an assumption; round 48 failed at +4.4% to +9.0%).
- Screen addition: the screen also fails if the end-of-run backlog is 2% or more in any of the three seeds, AM or PM. Round 48's screen passed while ten seeds failed on backlog.

The run was on the project lead's laptop session on 2026-11-19. Steps A to C ran 11:39 to 11:50 AM Pacific. The loop took 3,948 s and ended with exit 0, and the whole run ended at 1:11 PM. The config was restored afterward and gave the baseline hashes again.

#### The restart

The first loop start was stopped about one minute in, before any seed ran, because round 48's loop files were still on disk (`target/membership-loop/` and `target/membership/*.json`). Without `--resume` the driver started a fresh state file but did not clear the folder. Passes 1 and 2 would have run their seeds on round 48's demand, and the pass-0 build would have read round 48's membership files. The laptop moved both folders to `target/r48-loop/` and restarted at 11:51 AM with the same config hash. Its first pass-0 check had compared round 48's leftover files and proved nothing, so it was redone on the new builds (true for both views, at mid-run and at the end). The driver now refuses to start without `--resume` when either exists (commit 1f9409d); it deletes nothing.

### Hashes

- Baseline: network 53c823f20d9165ed, shipped demand 9cdebdabf05c4460, training demand 2f9ae152b9bbf78e. Ten-seed baseline set 60r47-base, same inputs.
- Gate checks: fingerprint d45a275dd7be0713cec6a64394b7d8a9; `npx vitest run` on the gate-prior and membership-loop tests 32 of 32; nothing changed under `data/`.
- Config with the two entries: 99f6e16a372c7df3 (`apply-candidate.py` added 2 blocks, 13 lines).
- Candidate: network 53c823f20d9165ed (identical); shipped demand 93b8cef7ecaa5df5; training demand 0dc1dbdeefa03203; membership files shipped b625cdb060d12258, training a6bc6aff8bdbaeed. The stations file is identical.
- After the run the config was restored; the restore build gave 53c823f20d9165ed, 9cdebdabf05c4460 and 2f9ae152b9bbf78e.

### Loop behavior

The dry run matched the runbook. The split withholds 91 stations. Shipped view: PM 337 stations selected (245 link, 92 movement or route), AM 272 (200, 72), six gate stations static in each. Training view: PM 256 (187, 69) with 87 withheld, AM 201 (148, 53) with 77 withheld.

Three passes ran (0, 1, 2) plus the final builds. The stop rule did not fire: the flow and membership changes are still 1.72 to 2.32 standard errors in pass 2 for the PM and 1.79 to 2.62 for the AM, above the threshold of 1. The abort did not fire either: no build went above its static fit. Stations with pairs: shipped PM 335 of 337 in passes 0 and 1 and 336 in pass 2, shipped AM 271 of 272, training all. Zero hits: shipped PM sr24-clifton-claremont 1600>1771 (passes 0 and 1) and telegraph-51st 1629>1764; shipped AM telegraph-51st; training none. No station lacked an export.

Per pass: offered car demand in veh/h; from pass 1, the change in flow and in membership per station as a ratio to its seed standard error (flow / membership).

| Pass | Shipped PM | Shipped AM | Training PM | Training AM |
| --- | --- | --- | --- | --- |
| 0 | 27612 | 23204 | 25044 | 20584 |
| 1 | 26349; 4.24 / 3.55 | 22926; 4.23 / 3.45 | 24623; 3.87 / 3.40 | 20026; 3.32 / 3.25 |
| 2 | 26917; 1.91 / 2.32 | 23130; 2.62 / 1.97 | 24903; 1.72 / 2.05 | 19999; 1.79 / 1.95 |
| Final demand file | 26990 | 23187 | 24952 | 20328 |

### Ceiling lines per build

Offered car veh/h, static fit to final; then by flow type (through, local, ramp) static fit to final; the volume the projection removed (veh/h); and fitted stations within tolerance, before to after the projection. Ceiling stations: shipped 216 PM and 217 AM, training 222 PM and 223 AM. Above ceiling after the projection: 1 station by 1 veh/h in pass 1 of the shipped AM, 1 by 1 in the final training PM, none elsewhere.

| Build | Total | Through | Local | Ramp | Removed | Within tolerance |
| --- | --- | --- | --- | --- | --- | --- |
| Shipped PM, pass 1 | 27609 to 26347 | 5907 to 4429 | 10360 to 10581 | 11342 to 11338 | 49 | 200 to 198 of 343 |
| Shipped PM, pass 2 | 27609 to 26916 | 5907 to 4483 | 10360 to 11094 | 11342 to 11339 | 70 | 182 to 184 |
| Shipped PM, final | 27609 to 26988 | 5907 to 4460 | 10360 to 11189 | 11342 to 11339 | 77 | 175 to 175 |
| Shipped AM, pass 1 | 23202 to 22925 | 3745 to 3216 | 9586 to 9863 | 9871 to 9846 | 27 | 175 to 174 of 278 |
| Shipped AM, pass 2 | 23202 to 23128 | 3745 to 3056 | 9586 to 10226 | 9871 to 9846 | 46 | 164 to 163 |
| Shipped AM, final | 23202 to 23186 | 3745 to 3048 | 9586 to 10290 | 9871 to 9849 | 41 | 162 to 162 |
| Training PM, pass 1 | 25042 to 24621 | 2785 to 2062 | 10873 to 11200 | 11384 to 11360 | 73 | 156 to 156 of 260 |
| Training PM, pass 2 | 25042 to 24901 | 2785 to 2236 | 10873 to 11314 | 11384 to 11351 | 151 | 150 to 151 |
| Training PM, final | 25042 to 24951 | 2785 to 2116 | 10873 to 11475 | 11384 to 11360 | 154 | 150 to 150 |
| Training AM, pass 1 | 20582 to 20024 | 2455 to 1943 | 8314 to 8340 | 9813 to 9741 | 9 | 132 to 132 of 205 |
| Training AM, pass 2 | 20582 to 19997 | 2455 to 1897 | 8314 to 8315 | 9813 to 9785 | 18 | 120 to 119 |
| Training AM, final | 20582 to 20327 | 2455 to 2176 | 8314 to 8356 | 9813 to 9795 | 117 | 108 to 110 |

Each static-fit total here is 2 to 3 veh/h below the pass-0 offered figure in the demand file (for example 27609 against 27612). The laptop did not trace the difference.

Total offered demand stays below the static fit in every build. Through demand falls 20 to 26% in the shipped view. Local demand rises: +829 veh/h in the shipped PM, +704 in the shipped AM, +602 in the training PM, +42 in the training AM. Fitted stations within tolerance fall over the passes in every view, for example 200 to 175 of 343 in the shipped PM. The worst five gates per build and the final per-gate dumps are in the evidence (`laptop/ceilings-per-build.md`, `gate-prior/`).

### Screen, three seeds

Baseline to candidate. PM fitted 73 to 85 of 92, PM held out 14 to 12 of 24, AM fitted 70 to 71 of 77, AM held out 14 to 16 of 19. Gridlock in the judged zone was 0 in both periods. Backlog was under 2% in 3 of 3 seeds in both periods (mean and max): AM 0.13% and 0.21% to 0.54% and 0.78%; PM 0.30% and 0.49% to 1.56% and 1.96%. The PM maximum sits just under the line. The screen passed.

### Keep rule, ten seeds

"Fitted" stations are in the demand fit. "Held out" stations are withheld by the frozen split and scored on the cross-validation demand. Each count is the number of stations that pass GEH on the ten-seed mean. D5 is the four headline freeway shares for Hillegass St and Colby St (within 10 points). Whole-street traversals are the eight street runs checked end to end (within GEH 5). D16 is the stability check: backlog under 2% of trips, no backlog growth, and cars cleared from gridlock in the judged zone within the limit. The baseline is the ten-seed set 60r47-base.

| Line | Line to meet | Baseline | Round 48 | Candidate | Result |
| --- | --- | --- | --- | --- | --- |
| PM fitted | 74 | 74 of 92 | 78 | 81 of 92 | pass |
| PM held out | 14 | 14 of 24 | 13 | 13 of 24 | fail |
| AM fitted | 70 | 70 of 77 | 72 | 74 of 77 | pass |
| AM held out | 14 | 14 of 19 | 15 | 14 of 19 | pass |
| D5 headline shares | 4 of 4 | 4 of 4 (mean error 4.6) | 2 (12.5) | 2 of 4 (mean error 10.6) | fail |
| Whole-street traversals | 8 of 8 | 8 of 8 | 8 of 8 | 7 of 8 | fail |
| D16 stability | holds | holds | fails AM and PM | holds in every period | pass |
| Validation suite | 67 of 74 | 67 of 74 | 67 | 67 of 74 | pass |

D5 detail, PM headline shares, observed against modeled (candidate): Hillegass St northbound from the freeway 47 against 52.6 (ok); Colby St northbound from the freeway 47 against 50.4 (ok); Hillegass St southbound to the freeway 68 against 48.6 (-19.4, fails); Colby St southbound to the freeway 45 against 31.0 (-14.0, fails).

Whole-street failure: PM Colby St southbound, modeled 81 veh/h against 39 observed, GEH 5.5. The baseline modeled 57, GEH 2.5.

D16 detail. PM: backlog under 2% in 10 of 10 seeds (mean 1.33%, max 1.96%); cars cleared from gridlock in the judged zone 0.20 per hour (max 2.00 in one seed). AM: 10 of 10 (mean 0.43%, max 0.78%). Midday: 10 of 10.

### Reported lists

Baseline to candidate, shipped view (training view in brackets). These are reported, not conditions.

- Five diagonal stations, PM, counted 178: simulated sum 495 to 355 [1234 to 492]; simulated over counted 2.78 to 2.00 [6.93 to 2.77]. By station, with the count: Forest St EB 183 to 113 [516 to 170] (66); McAuley St EB 83 to 60 (12); 60th St EB 76 to 62 (23); Ayala Ave NB 81 to 61 (60); Howell St SB 72 to 60 (17). AM, four stations, counted 110: 206 to 175 [428 to 293].
- Colby St northbound, simulated over counted on the seven blocks with counts: PM 0.75 to 0.77 [0.77 to 1.01]; AM 0.73 to 0.77 [0.87 to 0.86].
- SR-24 mainline, PM: node 602 entry offered 3945 to 3943, flow 3896 to 3707, trips waiting 46 to 168 in 10 of 10 seeds [training 48 to 153]; node 1719 entry 947 to 947, flow 948 to 949, waiting 0; node 675 exit flow 3770 to 3683; node 1726 exit flow 710 to 670. AM: node 602 waiting 4 to 16; node 675 exit flow 3152 to 3156; node 1726 exit flow 823 to 800.
- Through cars in the study area, per hour: PM 729 to 852 [1019 to 986]; AM 447 to 425 [549 to 512].
- SR-24 ramps, PM, against the target, shipped [training]: Claremont on (598) 773 to 692 [975 to 844]; Clifton off (617) 697 to 723 [943 to 882]; 52nd on (996) 968 to 916 [1054 to 955]; 52nd off (1024) 1029 to 995; MLK on (1547) 1266 to 1438 [1014 to 1082]; MLK off (1614) 1512 to 1522; node 280 (190) 282 to 265 [532 to 705]; Telegraph on, node 701 (657) 906 to 1021 [1272 to 1300]; Aileen off, node 702 (621) 724 to 731. The AM and the other ramps are in `laptop/compare.md`.
- Travel times inside the observed range: 7 of 12 to 6 of 12. PM Telegraph Ave southbound 335 to 475 s (range 300 to 376, now too slow); PM College Ave northbound 236 to 305 s and southbound 216 to 283 s, both still inside. AM inside: Telegraph Ave northbound, Shattuck Ave southbound, College Ave southbound. All rows are in `laptop/travel-times.md`.
- The 20 gates that grew most in round 48, offered veh/h, shipped PM, only those that changed (origin/destination where both moved): 577 178/417 to 116/142; 974 924 to 778; 952 171 to 159; 288 174/150 to 116/143; 8 destination 253 to 234; 973 destination 1126 to 1003; 184 destination 771 to 664; 943 1194/990 to 1069/857; 1672 660 to 659; 183 1023 to 1021; 602 3945 to 3943; 675 3778 to 3776; 1674 destination 1305 to 1306. Nodes 1398, 1756, 276, 1719, 1219, 1726 and 275 are unchanged. None of the 20 grew by more than 1 veh/h in any view or period (`laptop/gates20.txt`; all 123 gates in `laptop/gates-pm.md` and `laptop/gates-am.md`).

### Trips waiting by gate

Trips still waiting at the end of the run, seed mean, baseline to candidate. All origins: PM 78 to 355, AM 27 to 99.

| Gate | PM baseline | PM candidate | AM baseline | AM candidate |
| --- | --- | --- | --- | --- |
| 602 | 46 | 168 | 4 | 16 |
| 183 | 14 | 0 to 4 | 0 to 0.2 | 0 to 0.1 |
| 1756 | 0 to 1 | 81 | 18 | 69 |
| 1398 | 0 to 1 | 12 to 14 | about 0 | about 0 |

A gate missing from a seed's top-10 backlog table is given as a range, 0 at the low end and the tenth row at the high end (`laptop/backlog-gates.md`). No seed was rerun for these.

### Reading (the lead's reading, 2026-11-19)

The ceilings did their job. No gate grew (none of the 20 by more than 1 veh/h), D16 holds in every period, the diagonal fell from 495 to 355 against 178 counted, PM fitted rose to 81 and AM fitted to 74.

The fit, though, turned 20 to 26% of through demand into local demand (+829 veh/h shipped PM, +704 shipped AM). Fitted stations within tolerance inside the fit fell over the passes (shipped PM 200 to 175 of 343), and the stop rule did not fire, so the loop has not converged.

The laptop's breakdown of the growth (`laptop/nodes50-shipped.md`, `nodes50-training.md`, `shares50-pm.md`) shows where it sits. All of it is at non-gate nodes outside the study area: in the shipped PM, flows from outside nodes to gates rose by 480 veh/h, flows between two outside nodes by 339 and flows from gates to outside nodes by 102, while flows touching a study-area node fell by 93. Many of those nodes grew from almost nothing (node 1210, Hillegass Ave and Woolsey St, as an origin: 1 to 92 veh/h). On Colby St southbound, cars not headed to the freeway rose from 151.5 to 187.2 per hour and cars headed to it fell from 106.1 to 83.1, and the extra whole-street cars mostly turned in from Alcatraz Ave. The link from the added trip ends to the Colby St southbound overshoot is an inference from these tables; no trip was traced from its origin to the block.

Trips waiting at Claremont Ave (node 1756) rose from about 0 to 81 in the PM and from 18 to 69 in the AM with an unchanged gate total (412 and 567 in the PM, 487 and 428 in the AM). The ceilings hold the totals but not the queue, so the queue there comes from routing inside the network, not from offered volume.

### Verdict

Fails the keep rule on three lines: PM held out 13 of 24 (line 14), D5 2 of 4 (line 4), and whole-street traversals 7 of 8 (line 8 of 8, PM Colby St southbound). Not adopted. The code stays on main with the switch off, and the shipped config has no `gatePriorTotals` or `simulatedMembership` entry. The published data are unchanged. The change is archived with its evidence.

### Next lead

Run the same loop with ceilings on every origin and destination node total, not only gates, anchored on the static fit. The fit can then move trips among pairs but cannot convert through demand into local demand.

## Forty-eighth round: simulated membership for every exported station (not adopted) (2026-11-19)

Fails the keep rule, not adopted (change calibration-round-48, archived). The published network 53c823f20d9165ed, demand 9cdebdabf05c4460 and cross-validation demand 2f9ae152b9bbf78e stand. Simulator fingerprint d45a275dd7be0713cec6a64394b7d8a9 throughout. Nothing under `data/` or `public/data/` changed apart from this record. The evidence is in `openspec/changes/archive/2026-11-19-calibration-round-48/evidence/` (laptop commits 534e31d and 71ce359), and the numbers below come from the laptop's report.

### What was tried

The demand fit decides which origin-destination pairs count toward each station from a static route assignment. This round used the simulator's own route choice instead. A loop runs the simulator for ten seeds, records which pairs actually pass each exported station, and refits demand with those pairs as the membership. The switch is `countFit.throughTargets.simulatedMembership` (`tools/membership-loop.ts`, `tools/lib/membership-loop.ts`). It is absent from the shipped config, so it is off by default. The through-car targets and the hand-picked `measuredStations` list stay as they are while the entry is present (design D12). The keep rule (D7), the screen and the stop rule (D11) were written before any run.

The run was on the project lead's laptop session on 2026-11-19, runbook steps A to G, 8:29 to 9:43 AM Pacific, starting at 816c7b5. Step H (the loop again with the prior worth 20 trips) was not run. During the run HEAD moved to 5cebe93 through round 47 evidence commits and a re-sign; no code changed.

### Hashes

- Baseline (the round 47 ten-seed set 60r47-base, inputs identical to this round's baseline): network 53c823f20d91, demands 9cdebdabf05c and 2f9ae152b9bb, stations c9db41c930ac, split be72380b485e, targets 9d1d593d3d35, simulator d45a275dd7be. It reproduces 74 of 92, 14 of 24, 70 of 77 and 14 of 19, and D5 at 4 of 4 (mean error 4.6).
- Gate checks: fingerprint d45a275dd7be0713cec6a64394b7d8a9; `npx vitest run tools/membership-loop.test.ts` 20 of 20; baseline hashes 53c823f20d9165ed, 9cdebdabf05c4460 and 2f9ae152b9bbf78e; nothing changed under `data/`.
- Config with the entry: b74e86f898dd3a8f.
- Candidate: network 53c823f20d9165ed (identical); shipped demand 1771a9c4a51968c6; training demand 83396aeb2a4b1b63; membership files shipped 8f11b43838d3134d, training b99c26686c4c0cfc. After the run both views were rebuilt from the saved membership files with the same config hash and gave 1771a9c4a51968c6 and 83396aeb2a4b1b63 again.

### Loop behavior

The dry run matched the runbook. The split withholds 91 of 357 stations. Shipped view: PM 337 stations (245 link, 92 movement or route), AM 272 (200, 72), with the six gate stations static in each. Training view: PM 256 (187, 69), AM 201 (148, 53), none static.

Three passes ran (0, 1, 2). The stop rule did not fire: after pass 2 the ratios of change to standard error are still 1.74 to 2.87 in every view and period, against a threshold of 1. Every build after pass 0 printed the simulated-membership note, and no station lacked an export in any pass. The final fit reports say "30 runs": shipped PM 336 of 343 stations, shipped AM 271 of 278, training PM 256 of 260, training AM 201 of 205. Those counts are what is left after the zero-hit stations are removed. Pass 0 reproduced the baseline demand periods in both views.

Per pass: offered car demand in veh/h; stations with pairs; stations with zero hits; then, from pass 1, the change in flow and in membership per station as a ratio to its standard error (flow / membership).

| View, period | Pass 0 | Pass 1 | Pass 2 |
| --- | --- | --- | --- |
| Shipped PM | 27612; 335 of 337; zero hits: sr24-clifton-claremont move 1600>1771, telegraph-51st move 1629>1764 | 28169; 335 of 337; same two; 3.84 / 3.79 | 29107; 336 of 337; telegraph-51st; 2.17 / 2.80 |
| Shipped AM | 23204; 271 of 272; telegraph-51st | 24819; 271 of 272; telegraph-51st; 4.44 / 3.68 | 24861; 271 of 272; telegraph-51st; 2.25 / 2.22 |
| Training PM | 25044; 256 of 256; none | 25428; 256 of 256; none; 3.74 / 3.82 | 26455; 256 of 256; none; 1.86 / 2.87 |
| Training AM | 20584; 201 of 201; none | 21407; 201 of 201; none; 2.77 / 3.45 | 21755; 201 of 201; none; 1.74 / 2.60 |

### Keep rule, ten seeds

"Fitted" stations are in the demand fit. "Held out" stations are withheld by the frozen split and scored on the cross-validation demand. Each count is the number of stations that pass GEH on the ten-seed mean. D5 is the four headline freeway shares for Hillegass St and Colby St. Whole-street traversals are the eight street runs checked end to end. D16 is the stability check: backlog under 2% of trips, no backlog growth, and cars cleared from gridlock in the judged zone within the limit.

| Line | Baseline | Candidate | Line to meet | Result |
| --- | --- | --- | --- | --- |
| PM fitted | 74 of 92 | 78 of 92 | 74 | pass |
| PM held out | 14 of 24 | 13 of 24 | 14 | fail |
| AM fitted | 70 of 77 | 72 of 77 | 70 | pass |
| AM held out | 14 of 19 | 15 of 19 | 14 | pass |
| D5 headline shares | 4 of 4, mean error 4.6 | 2 of 4, mean error 12.5 | 4 of 4 | fail |
| Whole-street traversals | 8 of 8 | 8 of 8 | 8 of 8 | pass |
| D16 stability, every period | holds | fails in AM and PM (midday holds) | holds | fail |
| Validation suite | 67 of 74 | 67 of 74 | 67 | pass |

D5 detail, observed / baseline / candidate: Hillegass St southbound to the freeway 68 / 58.1 / 43.8 (fails); Colby St southbound to the freeway 45 / 41.4 / 29.0 (fails); Hillegass St northbound from the freeway 47 / 48.4 / 52.7; Colby St northbound from the freeway 47 / 50.5 / 51.3.

D16 detail. The failure is backlog, not gridlock.

- PM: backlog under 2% in 0 of 10 seeds (mean 2.97%, max 3.36%), baseline 10 of 10 (mean 0.28%, max 0.49%). Backlog growth fails in seeds 3 and 9. Cars cleared from gridlock in the judged zone: 0.50 per hour (max 3), under the limit; in all zones 29.0 per hour against 4.8. Arterial speed 6.71 against 7.94 m/s.
- AM: backlog under 2% in 7 of 10 seeds (mean 1.87%, max 2.35%), baseline 10 of 10 (mean 0.11%). Arterial speed 7.72 against 8.97 m/s.

Trips still waiting at the end of the run, seed mean, baseline to candidate:

| Period | Where | Baseline | Candidate |
| --- | --- | --- | --- |
| PM | all | 78 | 830 |
| PM | SR-24 eastbound entry (node 602) | 46 | 270 |
| PM | San Pablo Ave (node 183) | 14 | 229 |
| PM | Claremont Ave (node 1756) | about 0 | 142 |
| PM | Claremont Blvd (node 1398) | about 0 | 55 |
| AM | all | 27 | 464 |
| AM | Claremont Blvd (node 1398) | about 0 | 219 |
| AM | Claremont Ave (node 1756) | 18 | 178 |

Screen, three seeds: baseline PM 73 of 92 and 14 of 24, AM 70 of 77 and 14 of 19, judged gridlock 0 and 0; candidate PM 80 of 92 and 12 of 24, AM 73 of 77 and 15 of 19, judged gridlock 0 and 0. The screen passed (PM held out down 2, within the allowed 3). It does not measure backlog, so it could not show the failure the ten-seed run found.

### Why it failed

The loop added 1,200 to 2,100 veh/h of car demand at gates that have no count. Offered demand in the demand files, car veh/h, baseline to final candidate:

| Period, view | Total | SR-24 EB entry (602), origin | SR-24 WB entry (1719), origin | SR-24 WB exit (675), destination | SR-24 EB exit (1726), destination | Surface gates, origin | Surface gates, destination |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PM shipped | 27612 to 28816 (+4.4%) | 3945 to 4114 | 947 to 1232 | 3778 to 3949 | 709 to 854 | 11585 to 12174 | 13184 to 13819 |
| PM training | 25044 to 26891 (+7.4%) | 4112 to 4368 | 753 to 700 | 4156 to 4331 | 891 to 1119 | 9453 to 10210 | 11473 to 12390 |
| AM shipped | 23204 to 25301 (+9.0%) | 3656 to 3676 | 337 to 844 | 3159 to 3366 | 818 to 831 | 10289 to 11362 | 9406 to 10846 |
| AM training | 20584 to 21936 (+6.6%) | 3696 to 3730 | 376 to 746 | 3859 to 4147 | 765 to 834 | 7930 to 9132 | 8644 to 9411 |

The fit report's counted gate families stay on target: in the PM, gate entering is 2214 to 2213 against a target of 2200, and gate leaving is 2111 to 2121 against 2076. The extra demand sits at gates with no count: the SR-24 mainline entries and exits, San Pablo Ave, and Claremont Ave and Blvd.

The SR-24 eastbound entry (node 602) cannot carry it. Its simulated PM flow went from 3896 to 3819 veh/h (shipped) and from 4050 to 3994 (training), while trips waiting there rose from 46 to 270 and from 48 to 338. The mainline takes no more than about 3,900 veh/h, so the extra offered demand queues. In the AM the flow there was 3670 to 3680 and the wait 4 to 12. The Claremont gates queue the same way. The backlog fails D16 in both peaks, slows Telegraph Ave southbound (PM 335 to 510 s, observed 300 to 376) and College Ave southbound (PM 216 to 323 s, observed 202 to 293), and moves the two southbound freeway shares out of D5.

Mean through cars per hour on the study area's residential and service streets (per-seed calibrate report): PM shipped 729 to 944, training 1019 to 1080; AM shipped 447 to 466, training 549 to 532.

### What improved

- Fitted counts: PM 74 to 78 of 92, AM 70 to 72 of 77. Older counts, which are not conditions: AM fitted 35 to 40 of 48, AM held out 8 to 14 of 16, PM fitted 55 to 65 of 95, PM held out 16 to 12 of 34.
- The diagonal. Five diagonal stations, PM, counted 178 (Forest St EB 66, McAuley St EB 12, 60th St EB 23, Ayala Ave NB 60, Howell St SB 17). The simulated sum went from 495 to 462 in the shipped view and from 1234 to 651 in the training view. Per station, baseline shipped and training, then candidate shipped and training: Forest St 183, 516 then 151, 260; McAuley St 83, 183 then 78, 99; 60th St 76, 162 then 80, 83; Ayala Ave 81, 212 then 73, 129; Howell St 72, 162 then 80, 80. AM, four stations, counted 110: 206 and 428 (baseline shipped, training) to 165 and 341.
- Colby St northbound, simulated over counted, on the seven northbound blocks with counts (2591, 2593, 2595, 2597, 2599, 2601, 2605; the runbook said six): PM shipped 0.75 to 0.81, training 0.77 to 0.87; AM shipped 0.73 to 0.79, training 0.87 to 0.88. Whole-street PM Colby St northbound: 73 to 83, observed 102.
- SR-24 ramps, PM, target; baseline shipped, training; candidate shipped, training: Claremont on (833) 598; 773, 975; 690, 850. Clifton off (683) 617; 697, 943; 750, 905. 52nd on (725) 996; 968, 1054; 923, 975. 52nd off (727) 1024; 1029, 1013; 1054, 1040. MLK on (679) 1547; 1266, 1014; 1513, 1175. MLK off (719) 1614; 1512, 1519; 1526, 1481. MLK Grove St on (280) 190; 282, 532; 240, 633. Telegraph on (701) 657; 906, 1272; 1068, 1305. Aileen off (702) 621; 724, 646; 733, 721. The other 13 ramps and the AM table are in the archived evidence.

### Also reported

- Travel times inside the observed range: 7 of 12 to 4 of 12. PM College Ave NB 236 to 295 s and Telegraph Ave NB 321 to 338 s stay inside the range; Shattuck Ave NB 266 to 279 s and SB 272 to 280 s were too slow before and after. AM: College Ave NB 275 to 312 s and SB 181 to 209 s are now too slow; Telegraph Ave SB 287 to 315 s; Shattuck Ave NB 205 to 230 s.
- Flips: PM 8 fail to pass and 5 pass to fail; AM 4 and 1. The PM held-out net of minus 1 comes from three flips: 2601 Colby St 63rd to 63rd NB (fail to pass); 1897 Canning St 59th to McAuley St SB, 21 to 10 against 49 counted (pass to fail); 1867 60th St Howell to Canning WB, 55 to 64 against 25 counted (pass to fail).

### Verdict

Fails the keep rule on three lines: PM held out 13 of 24 (line 14), D5 2 of 4 (line 4), and D16 in the AM and PM. Not adopted. The code stays on main with the switch off, and the shipped config has no `simulatedMembership` entry. The published data are unchanged. Step H was not run. The change is archived with its evidence.

### Next lead

Run the same loop with the totals of the uncounted gates held fixed, so that offered demand cannot grow at gates with no count. The loop then keeps what helped (fitted counts and the diagonal) without the added load on the SR-24 eastbound entry and the Claremont gates. The screen should also add a backlog line, since it passed this candidate.

## Router diagnosis for the diagonal (diagnostic, nothing adopted) (2026-11-19)

Nothing shipped changed. Published network 53c823f2, demand 9cdebdab. Every run was a single seed (seed 1, PM peak, 60 min) in the cloud container, so every figure below is a diagnostic, not an assessment result. One seed moves the fitted-station pass count by about 3 and the diagonal sum by 10 to 15% between neighboring settings. The runs used the throwaway branch `router-diagnosis` (6bf5f6a), which adds environment switches to `eff.rs` and `sim.rs` plus scoring scripts under `tools/diag/`. It changes the simulator fingerprint source and is not for merge. The Shattuck tests changed network data only and ran on the original binary (fingerprint d45a275dd7be0713cec6a64394b7d8a9).

Metrics. DIAG5 is the sum of the simulated flow at the five diagonal stations, in cars per hour, against the counted 178 (Forest St EB 66, McAuley St EB 12, 60th St EB 23, Ayala Ave NB 60, Howell St SB 17). The pass counts are stations within GEH 5, as fitted/held out (base 70 of 92 and 14 of 24 PM). Colby St NB is the sim/count ratio of six block stations (base 742/1046 = 0.71). Travel times are seconds.

### What was asked

The audit above found the simulation carrying 2 to 5 times the count on the diagonal Telegraph Ave, McAuley St or 60th St, Ayala Ave or Howell St, Forest St, Claremont Ave, while the demand fit matches the counts. This diagnosis asked whether the router's cost model sends those trips there, and whether a router change would fix it.

### How route cost is built

A route costs the sum over its arcs of link cost times a class weight, plus a movement cost, each arc perceived with a per-driver normal error.

- Link cost is the larger of free-flow time (length over speed limit, plus 3 s per hump, HUMP_FF_PENALTY, ASSUMPTION) and a moving average of measured link times (alpha 0.3, refreshed every 60 s). The measured time includes queue and signal wait.
- Movement cost is static (turn penalty, control constant, crossing time at the turn speed) plus the measured movement time minus the measured link time.
- Class weight LOCAL_COST_FACTOR is 1.25 on residential and service links (ASSUMPTION, no source) and 1.0 elsewhere.
- Turn penalties: right 1 s, left 4 s, U-turn 25 s (ASSUMPTION). Turn speeds: right 4, left 5, U-turn 3 m/s, through 1.4 times the limit, circle 5 m/s (ASSUMPTION).
- Control constants from `crates/sim/data/node-delays.json`: signal 10 s, all-way stop 8 s, minor stop 14 s, circle 4 s, uncontrolled 0 (round 12).
- Perception is probit [DaganzoSheffi1977][Sheffi1985 eq 11.12] with variance ROUTE_DISPERSION_S = 2.0 (ASSUMPTION, chosen by sweep in round 31) times the arc cost, drawn once per driver and arc.
- GUIDED_SHARE 0.46 [Guin2021] (transfer ASSUMPTION) re-plans each epoch. Others keep the departure route unless blocked. SWITCH_BAND 0.2, SWITCH_MIN_GAIN_S 30, MAX_SWITCHES 2, MIN_SWITCH_GAP_S 120, BLOCKED_REROUTE_S 60 (ASSUMPTION) [Mahmassani1987][Srinivasan2000][Di2016]. INITIAL_CONGESTION 1.3 (ASSUMPTION).

The demand fit's static assignment uses the same local factor, turn penalties, constants and dispersion, but link time is free flow plus BPR (alpha 0.15, beta 4) with control delay subtracted, and it has no measured movement times and no live queues.

### The diagonal is the router's own cheapest path

Of 198 through trips that used a diagonal link, 80 went to south Oakland, 61 to the SR-24 westbound on-ramps, 22 to the hills via Claremont Ave, 11 to Telegraph Ave south and 24 elsewhere. With dispersion 0 (137 trips, 115 of which drive the router's best route), the diagonal beats the arterial alternative (all study-area locals closed) by 49 s mean and 24 s median of perceived cost (583 against 631 s). Measured link plus movement time is 373 against 442 s, and the route is 3,184 against 3,408 m.

For the ramp-bound trips (Berkeley north and west streets to the Claremont Ave/Hudson St ramp), the diagonal is 1,498 m with perceived cost 282 s. The arterial route (Telegraph Ave, Alcatraz Ave, College Ave, Claremont Ave) is 2,159 m at 397 s: 660 m (30%) longer, with 15 to 34 s of delay on each of four approaches. The fit's static assignment sends the same pairs to the 52nd St ramps and puts only 13 of the 198 trips on the diagonal. In the simulator the Telegraph Ave approaches to those ramps carry 20 to 40 s per signal, so drivers pick the Claremont ramp. The diagonal has almost no control (uncontrolled junctions at Ayala/McAuley, Ayala/Howell, Howell/59th/60th, per the imagery survey) and the simulation drives it near the 25 mph limit.

### Variants tried (PM seed 1; DIAG5 base 901 against 178)

- Local factor (all drivers): 1.6 gives 866, 2.0 gives 953, 3.0 gives 812; Colby St NB falls to 0.48, 0.42, 0.15 and fitted passes to 67, 62, 57. At 3.0 the arterial alternative saturates (measured 380 to 560 s) and the perceived costs equalize (752 against 760 s). Unguided drivers at 2.0: 671, Colby NB 0.63.
- Arterial weight 0.8 gives 679 and 0.6 gives 659 (Colby NB 0.55 and 0.43). Dispersion 0 gives 885 and 8 gives 935. Guided share 0 gives 993 and 1 gives 845.
- Turn penalties (left/right, seconds): 7/3 gives 771; 10/5 gives 609 (fitted 75, held 12, Colby NB 0.72); 15/8 gives 850; 20/10 gives 594 (Colby NB 0.58). Left 10 alone gives 742 and right 8 alone gives 815. The results are not monotone (609, 850, 594), so no trend is claimed.
- Extra seconds per local-to-local movement at uncontrolled or two-way-stop nodes: 10 s gives 645, 30 s gives 456, but Colby NB falls to 0.30 and 0.08 and fitted passes to 58 and 47. This is the lowest diagonal flow reached, and it costs counted flow elsewhere.
- Double-charged control delay (below): drop the constant once the link is measured gives 863; link cost as the larger of free flow plus constant and measurement, with the constant dropped from the movement cost, gives 767 (Colby NB 0.74, fitted 72).
- Residential speed limit scaled 0.85, 0.75, 0.65 (physics and routing): 782, 946, 994, with Colby NB 0.60, 0.48, 0.43. A scale below 1 is not supported by the speed literature records seen (search records only, no values read).
- Combinations: turn 10/5 with unguided local factor 2.0 gives 633; 10 s crossing with arterial weight 0.85 and unguided factor 1.6 gives 602 (Colby NB 0.29, fitted 58); control fix with 0.85 speed gives 644; with turn 7/3 added, 741; control fix with turn 7/3, 702. AM (four stations, counted 110) ranged 173 to 332 across five variants, against a baseline of 291.
- Shattuck Ave capacity (data-only): a lane added on the Shattuck approaches at 55th St and Alcatraz Ave gives 844; the signals at 55th St and Alcatraz Ave removed gives 1,202; the lane plus the 55th St approaches gives 794.

No variant brought DIAG5 near 178. The ones that cut it by half or more also cut flow at Colby St NB, a station group that was close to its count. Its through cars are mostly SR-24 off-ramp traffic to Telegraph Ave north (45 of 97).

### Confirmed double charge of control delay

The link cost already contains queue and signal wait from the measured times, and `eff.rs` adds the 10, 14 and 8 s constants to the movement cost on top, so control delay is counted twice at signals and stops. The constants were written in round 12 from simulated time lost against the limit (flow-weighted median), and they were the free-flow prior of the static router. No decision to charge both is recorded, and the demand fit (round 44) subtracts control delay so queues count once. Removing it is principled and matches the fit, but it moved DIAG5 only from 901 to 767 or 863, and it changes the route cost code and so the simulator fingerprint.

### Shattuck Ave travel time

Shattuck Ave is the one arterial that fails against observed travel times: NB 268 s against 144 to 178 s, SB 316 s against 158 to 221 s. Telegraph Ave (314 and 351 s against 302 to 420 and 300 to 376 s) and College Ave (223 and 206 s against 188 to 318 and 202 to 293 s) are inside the range. The cause is the signals: NB loses 116 s at 52nd St, 55th St and Alcatraz Ave, and SB queues 600 m behind 55th St (cycle 79 s, 31 s green for Shattuck Ave). The 2013 EIR PM entering counts at Shattuck Ave/55th St show the simulation carrying about 260 veh/h too many on the cross street and about 30% too few on Shattuck Ave. This matters only to the trips that use Shattuck Ave as their alternative. No observed time exists for Alcatraz Ave or Claremont Ave.

### Conclusion

The diagonal is the cheapest path under the router as built, and no single parameter family removes it without damaging stations that now pass. No router change was sent on for a ten-seed assessment.

### Open leads

- The ramp peak-hour factor. Config `ramps.kFactor` 0.09 is an unsourced ASSUMPTION. Counted ramps give 0.0571 to 0.0877 (pooled 0.0734); this is round 46 (`calibration-round-46`). The simulated Claremont Ave ramp carries 740 to 898 veh/h against a count of 598, and ramp-bound trips are 61 of the 198 diagonal trips. Not tested here.
- The Caldecott Lane pair-sum fit (design D9 of round 46): one Caltrans row split 50/50 over two ramps. Its own round.
- Fitting demand to simulated routes, so that the fit's static assignment and the simulator's router agree on which ramp and which street these trips use.
