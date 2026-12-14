## Context

Baseline: round 56, the published model (fingerprint 3142ff3a8f8d129d7e2735334196b44f, shipped demand 83b9ed27ae867ad3, cross-validation demand 924b3e8167b2), scored on seeds 1 to 10 and 11 to 20 in `openspec/changes/archive/2026-12-08-add-cca-broadway-counts/evidence/rockridge.assessment-r57-base.md` and `-base-b.md`.

Round 59 (`openspec/changes/archive/2026-12-13-calibration-round-59/`) gives the option's semantics, its validation result (67 of 74, no new failure) and its traces. With round 58's inputs it scored, against round 56: PM fitted 83 to 85 and 81 to 86, PM held out 16 to 14 and 15 to 15, AM fitted 72 to 71 and 70 to 70, AM held out 17 to 17 on both sets. Its PM held-out misses on seeds 1 to 10 were interior streets near Canning St: two as in round 56, one as in round 58 (which fitted the Broadway counts without the option) and one new.

## Decisions

1. **The router option alone (project lead, 2026-12-13).** Round 60 changes only the simulator. The inputs are round 56's byte for byte, so a difference from round 56 comes from the router and the membership loop that refits demand on it.
2. **Round 59's code, unchanged.** The sim sources, the default and the validation bounds of cases b4 and l1 are those of commit 0ecb38d [Wardrop1952] [Sheffi1985] [Peeta2001].
3. **Keep rule, as in rounds 57 to 59, written before the run.** The candidate passes only if no line is worse than round 56 on either seed set:

   | Line | Seeds 1-10 | Seeds 11-20 |
   | --- | --- | --- |
   | PM recent fitted, GEH < 5 | 83 of 89 | 81 of 89 |
   | PM recent held out | 16 of 18 | 15 of 18 |
   | AM recent fitted | 72 of 77 | 70 of 77 |
   | AM recent held out | 17 of 19 | 17 of 19 |
   | D5 headline shares (PM) within 10 points | 4 of 4 | 4 of 4 |
   | Whole-street traversals, GEH < 5 | 8 of 8 | 8 of 8 |
   | D16 stability, every period | holds | holds |

4. **Publishing is separate.** A kept round changes the fingerprint, so the published proposals (paired-t-5, published 2026-12-13), results and redistribution files need a rebuild before the model can be published. The project lead decides that after the verdict.

## Risks

- The option raises the cost of lightly loaded residential links by 0.25 times the control constant through the class weight (`LOCAL_COST_FACTOR`, 1.25, an ASSUMPTION), so some short local trips may move to arterials and change the interior streets the held-out stations measure.

## Outcome

5. **Verdict: not adopted (project lead, 2026-12-14).** AM recent fitted on seeds 1 to 10 fell from 72 to 68 of 77: Colby St southbound between 61st St and 63rd St, 62nd St westbound and Canning St southbound, each already near GEH 5 in round 56, moved away from their counts. Every other line held or improved on both seed sets. On its own the option barely moved the Broadway approaches (the Telegraph Ave on-ramp 869 to 841 against 657).
6. **The option leaves the code again,** as after round 59, because the fingerprint hashes every simulator source. Round 56's membership, demand, assessment and noise file return, and the spec delta is not applied (archived with `--skip-specs`).
