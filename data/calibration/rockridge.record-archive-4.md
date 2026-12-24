# Rockridge baseline calibration record: archive, part 4

The forty-ninth and fiftieth rounds, moved unchanged from `rockridge.record.md` when the round 58 entry took it past the repository's 200 KB file limit (2026-12-12). The forty-eighth round and the router diagnosis for the diagonal, moved unchanged when the turn-restriction proposals were published (2026-11-22).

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
