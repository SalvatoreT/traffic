# Change: Pick each objective's winner before grouping variants, let a better score survive the size rule, and make the largest raw rise a criterion

## Why

The proposal ranking review of 2026-12-12 (`docs/reviews/proposal-ranking-2026-12-12.md`) found three ways the choice of published options could contradict its own rules:

1. Near-duplicate folding ran before the objectives picked their winners. Finalist 69 of the December 7 report (a Hillegass filter at 63rd, 26.4% removed, penalty 12, score 20.4) was folded into finalist 24 (a diagonal diverter at the same place, 28.5%, penalty 24, score 16.5), so fewest changes picked the lower-scoring diverter. `similar` also returned early for same-place and one-change pairs, so it skipped the check for a tradeoff between removal and the largest rise.
2. The two size checks, `simpler` and the Pareto-consistent listing, treated a penalty saving of 10 cars an hour or less as negligible. The penalty is already net of each block's noise band, so the tolerance counted noise twice. In a synthetic case a four-change package scoring 38 lost most cut-through removed to a three-change package scoring 35. `forced` did not help, because the consistent listing dropped the package anyway.
3. The penalty subtracts a band of twice the baseline standard deviation, at least 10 cars an hour, from each block's rise. A block with a wide band can carry the largest raw rise and still add nothing to the penalty. On P5 with a Slow Street on 62nd, Martin rose by 40.5 cars an hour, and its paired interval of +24.1 to +56.9 resolves that increase. The penalty came from 61st (9.0), and Martin had no influence on it. The finalists table also paired the through-car penalty block with the all-traffic penalty amount.

## What Changes

- `filter_pool` (`crates/sim/src/explore/report.rs`) applies validity, stability, dominance and the two size checks to an objective's pool. It no longer folds near-duplicates. Each objective picks its winner from its own filtered pool. After that, `similar::dedupe_around` groups variants: a package from any objective's pool that resembles a winner folds into it, the rest of the main pool folds among itself, and winners never fold.
- `similar` checks for a tradeoff between removal and the largest all-car rise before any other similarity reason.
- In pools ranked by the search score, a larger package survives both size checks when its score is strictly higher and its penalty lower. A score lead built only from an unresolved through-car gain at the same penalty still goes to the simpler package. The stability rule follows the same exception (project lead, 2026-12-12).
- The largest raw all-car rise on one block becomes a criterion of its own beside the score, whose weight does not change. Every filter keeps a package whose largest rise is smaller than the other's by more than the rise noise, which is the same noise the displacement rule uses. Ties in each objective go to fewer changes, then the smaller largest rise, then the earlier finalist.
- Variants carry their largest all-car rise (`largestRiseVehPerHour`) and residents' detour (`residentsDetour.secondsPerTrip`). The card and the text pages show both.
- The finalists table names the all-traffic block behind the penalty, or says none passed its band, and adds a column for the largest raw all-traffic rise with its paired interval. Check mode reports the penalty the same way.
- `REPORT_METHOD` goes from `paired-t-4` to `paired-t-5` in Rust and TypeScript.

## Impact

- Affected specs: `proposals` (low-harm search, consistent chosen options, stable options, near-duplicates, variants, named objectives, goal rules, reporting method).
- Affected code: `crates/sim/src/explore/{report,similar,objectives,check,paired}.rs`, `crates/sim/tests/{explore,objectives}.rs`, `src/lib/proposals.ts`, `src/components/Proposals.tsx`, `tools/lib/llms-docs.ts`, their fixtures and tests, `docs/data-files.md` and `data/proposals/README.md`.
- The simulator fingerprint does not change, because `src/explore` is outside it. Screening, beams and the search benchmark keep the score and the adjusted penalty, so recorded benchmark cases replay unchanged.
- Once deployed, the app marks the published Rockridge set as computed under an older reporting method until it is searched and confirmed again. The project lead chose to rerun it later, on the laptop, with confirmation seeds no earlier run used. The review's audit seeds 1001-1010 are now known and must not be used to confirm.
