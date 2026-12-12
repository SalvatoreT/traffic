# Proposal ranking review, December 12, 2026

Grouping similar plans and favoring smaller ones can each eliminate the higher-scoring finalist before an objective picks its winner. The spillover penalty can also ignore the block with the largest traffic increase. These decisions follow the [proposal spec](../../openspec/specs/proposals/spec.md). Revise the relevant requirements with the implementation. The examples below use Rockridge, but the rules apply to every study area.

The original audit used [24b52a4](https://github.com/SalvatoreT/traffic/commit/24b52a46e144b280092df784130dee04f482e996). I rechecked all three findings on [62a3384](https://github.com/SalvatoreT/traffic/commit/62a3384f7fede320ca9eb63b3f33fe4a9e8be296), which raised the default harm weight to 0.5 and fixed part of the size rule. The finalist numbers below refer to the December 7 report. They differ from the published option numbers.

## 1. Same-place grouping can change the winner

[Finalist 24](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/data/proposals/rockridge.md#L590) puts a diagonal diverter at 63rd and Hillegass. [Finalist 69](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/data/proposals/rockridge.md#L635) filters the Hillegass approaches there, keeping 63rd open east to west. Both slow Colby. The report records 69 as a variant of 24, which won the fewest-changes objective as P5.

| Discovery finalist | Through traffic removed | Adjusted penalty (cars/h) | Added seconds per local request | Approximate score |
| --- | ---: | ---: | ---: | ---: |
| 24, diverter | 28.5% | 24 | 2.1 | 16.5 |
| 69, filter | 26.4% | 12 | 0.3 | 20.4 |

The [score](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/search.rs#L278-L280) subtracts 0.5 times the penalty from the percentage removed. These calculations use rounded values from seeds 1 through 3. Both finalists already have measurements. [`keep_pool`](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L664-L669) folds them before [`objective_winner`](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L892-L915) can use those measurements. [`similar`](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/similar.rs#L69-L79) returns early for identical places and some one-change pairs, bypassing the check for a tradeoff between removal and peak rise. [`keeps`](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/similar.rs#L107-L116) favors 24 on removal.

In isolation, `FewestChanges` picks 69 when it sees both. This does not establish that 69 would win the full search. The audit repeated both plans over the same three periods on seeds 1001 through 1010. Applying the same formula gave the diverter 22.9 (30.07% removed, 14.32 penalty) and the filter 18.6 (25.48%, 13.70). Preserve the choice until each objective has evaluated it.

### Proposed change and acceptance tests

* Apply validity, eligibility and stability rules within each objective. Choose its winner before grouping variants for display. Review the [second similarity check when filling spare slots](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L921-L933) too.
* In the two-finalist example, give 69 the `FewestChanges` tag. A removal-only objective can still prefer 24. Keep both winners if they differ, and combine tags when they agree. Keep deterministic ties and fold genuinely equivalent alternatives.
* Cover same-place, one-change and similar-picture pairs in [objectives.rs](../../crates/sim/tests/objectives.rs) and [explore.rs](../../crates/sim/tests/explore.rs). Retain the variant link and reason. Show the rise and delay alongside [the variant's discovery seeds and through counts](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L1515-L1528) so readers can compare costs.

## 2. The size rule still overrides the score within 10 cars/h

The [December 7 fix](../../openspec/changes/archive/2026-12-07-raise-harm-weight-and-low-spillover-rockridge/design.md) protects larger packages when the adjusted penalty improves by **more than 10 cars/h**. This covers the original [December 6 finalists 7 and 8](https://github.com/SalvatoreT/traffic/blob/24b52a46e144b280092df784130dee04f482e996/data/proposals/rockridge.md#L567-L568), whose penalties differed by 153. Keep [the new regression test](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/tests/explore.rs#L951-L975).

Both [size comparisons](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L635-L665) still treat a saving of exactly 10 or less as negligible. Only the detour pool also compares delay. In the December 7 report, [37](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/data/proposals/rockridge.md#L603) lost to [14](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/data/proposals/rockridge.md#L580) despite saving 2 cars/h of penalty and 0.5 seconds per request. Finalist 14 also scored higher, so that example alone shows no score reversal.

In this synthetic case, the extra change saves eight cars/h of penalty. At the default weight that saving is worth four percentage points, more than the one point lost in through traffic removed.

| Changes | Removed | Penalty (cars/h) | Added seconds per request | Score | Current `MostRemoved` winner |
| ---: | ---: | ---: | ---: | ---: | --- |
| 3 | 45% | 20 | 5 | 35 | Yes |
| 4 | 44% | 12 | 1 | 38 | No |

The four-change package loses at `simpler`. Setting `forced = true` bypasses that check, then `consistent` drops it. Another objective may still list it. Check which package holds the objective tag.

### Proposed change and acceptance tests

* For score-ranked objectives, let a strictly better score survive both size checks. Use simplicity to settle equal scores. Keep the separate eligibility rule for `FewestChanges` and the delay comparison for `LeastDetour`. Review the earlier [stability and dominance checks](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L602-L634) for the same interaction.
* With the three-change package's penalty fixed at 20, test larger-package penalties of 12, 10 and 9.9, both with and without `forced`. The four-change design should win `MostRemoved` in all six cases under this proposal. Also test a truly dominated package and a tied score. Keep publication order separate from selection.

## 3. A wide baseline band can erase the largest increase from the score

I tested [P5 with a Slow Street added on 62nd](https://traffic.transit.directory/#v1;a=rockridge;p=pm_peak;s=dd,9q9p642ut2,41~ss,9q9p3cx9rf~ss,9q9p3fn62h). The figures are cars/h across both directions, averaged over matched seeds 1001 through 1010. Each run started with traffic on the network and counted link exits for the full PM peak hour. These runs are separate from the published confirmation runs. The network, demand and simulator match the [report fingerprints](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/data/proposals/rockridge.md#L6-L8).

| Block | Baseline | With plan | Change | Baseline band | Penalty |
| --- | ---: | ---: | ---: | ---: | ---: |
| Martin, Claremont to Ayala | 278.1 | 318.6 | +40.5 | 48.6 | 0.0 |
| 61st, Hillegass to Colby | 38.6 | 58.1 | +19.5 | 10.5 | 9.0 |

[`harm_calc`](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/search.rs#L222-L254) subtracts the larger of 10 cars/h and twice the baseline sample standard deviation, then floors the result at zero. Martin had the largest raw rise. The 61st Street block set the package penalty. Raising the weight alone still gives Martin zero influence on that penalty.

The [paired 95% interval](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/paired.rs#L1-L25) for Martin was +24.1 to +56.9 cars/h. Baseline spread measures differences between untreated runs. The interval measures uncertainty in the average change within matched runs. It covers seed variability only. Choosing the largest rise among many blocks makes this an exploratory comparison.

### Proposed change and acceptance tests

* Keep the [existing separate raw and adjusted maxima](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L324-L356). Make raw peak rise an explicit selection criterion. For example, retain alternatives that trade some removal for a smaller raw peak. Compare that policy with the current score on fixed cases before choosing any new weight. Label any tolerance as an assumption.
* Test the two blocks above, a case where every increase falls inside its band, and equal reductions with different raw peaks. When other costs tie, prefer the smaller raw peak. With fewer than ten pairs, report insufficient evidence for the sign of the change. Keep the practical threshold distinct from the paired interval.
* Check [screening](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/search.rs#L295-L312), full rechecks, [check mode](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/check.rs), and [benchmarks](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/bench.rs). The Markdown [finalist row](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/report.rs#L1886-L1893) currently pairs the through-traffic penalty block with the all-traffic amount. Use the all-traffic block when the penalty is positive and show that none exceeded its band otherwise.

## Reproduce the current behavior

Copy the Rust block into a temporary `crates/sim/tests/ranking_review.rs` and run `cargo test --locked -p traffic-sim --test ranking_review`. These assertions describe **62a3384**. Change the winner assertions when adopting the proposed rules. The first test uses summary values with no seed arrays, so the same practical floor applies as in three-seed discovery. The second uses simulated PM counts in seed order. Neither requires a search or downloaded data.

```rust
#[test]
fn ranking_review() {
    use traffic_sim::explore::{
        objectives::Objective::{FewestChanges, MostRemoved},
        report::{objective_winner, select_by_objectives, Final},
        search::score, Params,
    };
    let p = Params::new("test");
    let make = |ids: &[u16], cut: f64, harm: f64, delay: f64| Final {
        set: ids.to_vec(),
        places: ids.iter().map(|id| format!("p{id}")).collect(),
        base_vph: 100.0, scen_vph: 100.0 - cut, reduction_pct: cut,
        harm, detour_s: Some(delay), score: score(&p, cut, harm),
        closes: true, ..Final::default()
    };
    let check = |pair: [Final; 2], goal, expected| {
        assert_eq!(objective_winner(&pair, goal, &[0, 1]), Some(1));
        let (picks, _, _, _) = select_by_objectives(&pair, &p, 6);
        let winner = picks.iter().find(|x| x.objectives.contains(&goal)).unwrap();
        assert_eq!(winner.idx, expected);
    };

    let mut a = make(&[1, 2], 28.5, 24., 2.1);
    a.prior = true;
    let mut b = make(&[2, 3], 26.4, 12., 0.3);
    b.places = a.places.clone();
    check([a, b], FewestChanges, 0);

    for forced in [false, true] {
        for (harm, expected) in [(12., 0), (10., 0), (9.9, 1)] {
            let small = make(&[1, 2, 3], 45., 20., 5.);
            let mut large = make(&[4, 5, 6, 7], 44., harm, 1.);
            large.forced = forced;
            check([small, large], MostRemoved, expected);
        }
    }
}

#[test]
fn spillover_review() {
    use traffic_sim::explore::{paired::Paired, search::harm_calc, std_dev};
    let martin = [265., 292., 284., 286., 243., 232., 294., 279., 301., 305.];
    let plan = [265., 317., 366., 316., 285., 269., 345., 343., 350., 330.];
    let other = [45., 46., 42., 36., 40., 41., 34., 35., 38., 29.];
    let other_plan = [60., 59., 66., 52., 54., 58., 51., 60., 69., 52.];
    let effect = |a: &[f64], b: &[f64]| {
        Paired::of(&a.iter().zip(b).map(|(x, y)| y - x).collect::<Vec<_>>())
    };
    let d = effect(&martin, &plan);
    let e = effect(&other, &other_plan);
    let s = [std_dev(&martin), std_dev(&other)];
    let h = harm_calc(&[d.mean, e.mean], &s);
    assert_eq!((h.raw_worst, h.raw_increase, h.adj_block), (0, 40.5, Some(1)));
    assert!((d.half.unwrap() - 16.35068).abs() < 0.00001);
    assert_eq!(harm_calc(&[d.mean], &s[..1]).worst_adj, 0.);
    assert!((h.worst_adj - 8.99286).abs() < 0.00001);
}
```

For the implementation, update the proposal requirements for near-duplicates, consistent choices, named objectives and low-harm search together. Bump the reporting method for a selection change in [`REPORT_METHOD`](https://github.com/SalvatoreT/traffic/blob/62a3384f7fede320ca9eb63b3f33fe4a9e8be296/crates/sim/src/explore/paired.rs#L8-L11). Run `cargo test --locked -p traffic-sim --test explore --test objectives --test confirmed`. Check that invalid packages stay out, goal winners survive displacement and confirmation uses a frozen shortlist. Reserve new seeds for any fresh confirmation. The audit seeds above are now known.
