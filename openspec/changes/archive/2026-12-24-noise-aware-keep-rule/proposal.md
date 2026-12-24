# Change: A keep rule that allows for seed noise

## Why

A calibration round is adopted when it passes the keep rule: no line may be worse than the published model on seeds 1 to 10 or on seeds 11 to 20. The rule lives in each round's notes and one-off scripts, and it gives no allowance for noise. A station near GEH 5 changes sides from one seed set to the next, so a ten-seed pass count moves by one to three stations with nothing changed. Splitting the 20 seeds of round 56 at random into two sets of ten and scoring one against the other fails the rule in 75% of 400 splits. Rounds 57 to 60 were judged with it.

The project lead asked on 2026-12-24 for a rule scored on 20 pooled seeds with a margin set from measured seed noise.

## What Changes

- `tools/keep-rule.ts` (`npm run keep-rule`) compares a candidate's seed runs with the baseline's and writes the verdict. Each of the four recent-count lines (PM and AM, fitted and held out) is scored on the mean flow of at least 20 seeds a side. A line is worse only when a bootstrap test over the seeds puts the drop outside the noise [EfronTibshirani1993] [PhipsonSmyth2010].
- The pass/fail lines (D16 in every period given, D5 headline shares, whole-street traversals) are judged on the same pooled seeds. The candidate may not fail one that the baseline passes.
- The report names the drop each line can detect, the stations that changed sides, and whether any line improved beyond the noise.
- Round 56 and the candidates still on disk are scored again with the new rule, and round 60's record entry is corrected where it leaned on ten-seed counts.

## Impact

- Affected specs: `calibration` (new requirements for the keep rule).
- Affected code: `tools/keep-rule.ts`, `tools/lib/keep-rule.ts`, `tools/keep-rule.test.ts` (new), `package.json`.
- Affected docs: `docs/references.md`, `data/calibration/rockridge.record.md`, `data/calibration/README.md`, `data/demand/README.md`, `AGENTS.md`.
- Not affected: the simulator, the demand, the published data, and the rule that gives the site its calibrated label.
