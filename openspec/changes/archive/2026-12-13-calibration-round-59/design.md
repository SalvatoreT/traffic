## Context

Baseline: round 56, the published model (fingerprint of the build at 6e4af3b, shipped demand 83b9ed27ae867ad3, cross-validation demand 924b3e8167b2), scored on seeds 1 to 10 and 11 to 20 in `openspec/changes/archive/2026-12-08-add-cca-broadway-counts/evidence/rockridge.assessment-r57-base.md` and `-base-b.md`.

The router's cost of a link is `max(ff, ema)`, where the measured time (`ema`, `EMA_ALPHA` 0.3, refreshed every 60 s) holds queue, signal and stop wait. The movement cost adds a control constant from `crates/sim/data/node-delays.json` (signal 9 s, all-way stop 7, minor stop 14, circle 2), so a measured link is charged the wait twice. Round 54 found this and wrote the option; the record's round 54 entry has its results without a refit.

Trace of round 58's pass-0 demand (`evidence/ab-trace.txt`; demand `dae70e5db09b0d9a`, in which the Broadway gates send 517.5 veh/h to the freeway gates, against about 11 in round 56's demand), ten seeds, mean per seed:

| Measure | Option off | Option on | Count |
| --- | --- | --- | --- |
| Gate cohort via the Telegraph ramp / the Broadway ramp | 186 / 166 | 141 / 220.5 | |
| Time to the shared SR-24 link, via Telegraph / via Broadway | 348 s / 314 s | 362 s / 320 s | |
| Telegraph Ave on-ramp (node 701) | 996 | 945 | 657 |
| Broadway northbound, leaving the Broadway Terrace junction | 345 | 441 | 599 |
| College Ave westbound, entering Broadway | 248 | 310 | 388 |
| 51st St westbound, leaving Broadway | 823 | 876 | 590 |
| 51st St westbound, entering Telegraph Ave | 621 | 662 | 743 |
| Broadway northbound, approaching Broadway Terrace | 818 | 893 | 1,047 |

The two 51st St counts disagree with each other: 590 at Broadway in 2019 [CCA-Transport2020] and 743 at Telegraph Ave in 2013, with no junction between them that adds 150 cars an hour westbound. The fit cannot meet both, and this round does not try to settle which is right.

## Decisions

1. **One round with the option and the refit (project lead, 2026-12-13).** Round 54 tested the option on demand fitted to the old router and it failed; round 58 refitted without it and failed. This round changes both at once, because the trace shows the route choice the counts need only appears with the option on and the demand fitted to it.
2. **Round 54's semantics, unchanged.** The link cost is `max(ff + c, ema)` and the movement cost is the static cost less `c`, plus the movement's measured excess over `max(ff, ema)`, where `c` is the control delay of the link's end node and approach. Experienced time is the cost of a route in the references the router cites [Wardrop1952] [Sheffi1985] [Peeta2001]. Initial placement and the free-flow tables keep the static costs. The demand fit's static assignment already counts the delay once, so the two now agree.
3. **The default flips in `params.rs`.** Every tool (`calibrate`, the membership loop, `assess`, the WASM build) then uses the option without a flag, as with `queue_first_left`. The `calibrate` flags of round 54 stay for A/B runs.
4. **Round 58's inputs.** The Broadway counts are fitted, `local.deadEndFrontage` is set, the unread `travelTimes` block is gone and the split is round 57's. These are the inputs of the last two rounds, so a difference from round 58 comes from the router.
5. **Keep rule, as in rounds 57 and 58, written before the run.** The candidate passes only if no line is worse than round 56 on either seed set:

   | Line | Seeds 1-10 | Seeds 11-20 |
   | --- | --- | --- |
   | PM recent fitted, GEH < 5 | 83 of 89 | 81 of 89 |
   | PM recent held out | 16 of 18 | 15 of 18 |
   | AM recent fitted | 72 of 77 | 70 of 77 |
   | AM recent held out | 17 of 19 | 17 of 19 |
   | D5 headline shares (PM) within 10 points | 4 of 4 | 4 of 4 |
   | Whole-street traversals, GEH < 5 | 8 of 8 | 8 of 8 |
   | D16 stability, every period | holds | holds |

   The validation suite is reported: a case that newly fails is a finding for the project lead, and no deviation is marked reviewed in this round.
6. **Publishing is separate.** A kept round changes the fingerprint, so every published proposal, result and redistribution file needs a rebuild before the model can be published. The project lead decides that after the verdict.

## Risks

- The Telegraph ramp count (657) is a 2013 five-day count, and the gate ceilings come from the static fit, so the cohort may stay on that route even with the option on.
- The option raises the cost of lightly loaded residential links by 0.25 times the control constant through the class weight (`LOCAL_COST_FACTOR`, 1.25, an ASSUMPTION), as round 54 noted. That can push some short local trips onto arterials.

## Outcome

7. **Verdict: not adopted (project lead, 2026-12-13).** On seeds 1 to 10, PM recent held out fell from 16 to 14 of 18, below the 85% station rule, and AM recent fitted fell from 72 to 71 of 77. Seeds 11 to 20 lost no line. With the counts in the fit, the Broadway approaches carried traffic (Broadway northbound leaving Broadway Terrace 391 against a count of 599, from 35 in round 56), but the cars from the Broadway gates to SR-24 eastbound still split about evenly between the Telegraph Ave and Broadway on-ramps, and the Telegraph Ave on-ramp rose to 980 against 657.
8. **The option leaves the code again.** The fingerprint hashes every simulator source, so the option merged and off would still stop the published membership, proposals and results from matching the build. The sim changes of this change are reverted, round 56's inputs return byte for byte, and the spec delta is not applied (archived with `--skip-specs`). The option stays on branch `calibration-round-54` and in this change's history.
9. **Next: round 60 (project lead, 2026-12-13).** The option on with round 56's inputs, the Broadway counts left out of the fit, to judge the router change by itself.
