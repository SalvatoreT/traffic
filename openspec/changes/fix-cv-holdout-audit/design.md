## Context

Audit findings 1.1, 1.4 and 1.13 concern the training view of the demand build (`--view training`), which the assessment uses as the cross-validation demand. The lead validated them and made the calls below; this change implements them as decided.

## Decisions

D1. Training-view ramp remainder target: reporting fix only (lead decision).
- Keeping the ADT x K ramp station in training is specified (spec, "Derived targets are fitted in both views"; archived change `2026-11-22-derived-targets-not-judged`). Regrouping the lineage would make the `ix` legs derived, break the split and force a re-freeze, so it is not done.
- The training build writes its station file to `target/validation/<area>.stations.json`, next to the cross-validation demand. The path comes from `countFit.validation.demandOutput` (`trainingStationsPath`). `derivedTargetLines` scores the cross-validation column against those targets and prints both when they differ.
- Derived targets stay unjudged; only the figure they are compared with changes. The daily-total factors keep their citation [FHWA-TMG2022].

D2. Training `through` must not fall to zero (lead decision).
- A withheld route's through volume lies in [0, min(entry block, exit block)]: no car drives the whole street without entering at the first block and leaving at the last. ASSUMPTION: the midpoint, 0.5 x min. The split rule never holds the entry and exit blocks, so no held count enters the estimate. The same estimate, summed over the withheld routes and divided by their entry-block volume, replaces the indirect-through share when no diagram is eligible.
- Hardening: an entry's access-point count (`a.in`) is not used when the entry block is withheld, and `fillMissing` treats the entry as uncounted. A withheld exit block already returns `null`, so `fillMissing` handles it.
- Left as is: an exit whose block is withheld in both periods still fills to zero, because `fillMissing` has no ratio to scale from. The audit suggested imputing it from the mean of the other access points; the lead's decision keeps `null`.

D3. Assumed movements in training (lead decision, including the config edit).
- `first` comes from `resolveBlock(street, direction, fullRouteEnds).links[0]`, the link the route station reports, so the shipped view does not change.
- Each movement whose intent shares derive from a route count declares it in `sharesFrom` (Colby NB: `count route 2591>2605`; Hillegass NB: `count route 2676>2670`). In training, a withheld declared source keeps the movement, because its own turn count is not withheld, and replaces its intents with one neutral intent: share 1 over the union of the intents' from and to groups, split by seed volume, `wholeStreet` false (ASSUMPTION).
- The config hash changes, which forces both membership views to rerun. The lead accepted this because the full round reruns anyway.

## Risks

- The 0.5 factor is an assumption. The interval [0, min(entry block, exit block)] that it sits in is exact.
- The neutral intent places more of the movement on local origins than the configured shares do. That is the intended default when the shares cannot be used.
