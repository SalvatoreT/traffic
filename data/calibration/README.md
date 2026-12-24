# Calibration targets

`<area>.targets.json` holds observed route shares the baseline model should reproduce.

## Rockridge

Headline figures from a StreetLight Data select-link analysis (January to July 2025) of
Hillegass Ave and Colby St between Alcatraz Ave and Claremont Ave, provided by residents.
Only summary percentages are recorded; the underlying deliverable is not redistributed.
StreetLight samples connected devices, so the shares are estimates and not exact counts.

The ramp section of the targets file says the via-street shares are for trips from (on-ramp) or to (off-ramp) the north of the ramps: `freewayRamp.side` names that side, and a via street with a qualifier such as "Telegraph Avenue north of Alcatraz Avenue" counts only its links on that side of the cross street. The same file drives two readers: the report below and the demand fit (`tools/lib/share-targets.ts`), which turns each headline and ramp share into a ratio constraint.

Key finding: roughly half the traffic on both streets is traveling to or from the
freeway ramps at Claremont Ave, and almost none of the northbound traffic ends up on
College Ave. The model's baseline should show the same pattern before interventions
are compared.

## Running the calibration report

No npm needed (Rust only; reads `public/data/<area>.{network,demand}.json` and `<area>.targets.json`):

```
cargo run --release -p traffic-sim --bin calibrate -- --area rockridge --period pm_peak --minutes 60 --scale 1.0 --seed 1
```

Options: `--local-factor <x>` (override the residential/service perceived-cost multiplier), `--guided-share <x>` (share of drivers that follow live guidance and re-evaluate their route every 60 s epoch, 0 to 1, default 0.46; `--reroute-share` is the old name), `--switch-band <x>` (relative indifference band, default 0.2), `--no-rtor` (forbid right turns on red; they are allowed after a stop by default, an ASSUMPTION), `--no-queue-first-left` (permissive left turns at signals by the rule used before the queue-first method of [Fambro1991] became the default, for A/B checks), `--select-od <path>` (write the origin-destination pairs and trip counts of each headline select-link block), `--demand <path>` and `--network <path>` (read other files than `public/data/<area>.{demand,network}.json`, for A/B runs of variant demand), `--cars-only` and `--drop bicycle,pedestrian` (leave modes out), `--adapt-min <m>` (minutes between signal adaptations, default 5, 0 keeps the start-up plans), `--motorway-removal` (apply the gridlock breaker on ramps and the freeway stub too), `--warmup <min>` (flow tables ignore the first N minutes of runs of 30+ min, default 10), `--out <dir>`, `--no-write` (print only; with `--seeds` no report file is written either, and seed files go to the system temp directory unless `--keep-seeds` names one), `--link-flows` (adds per-link use, physical passages at the start and stop line (`linkStartVehPerHour` and `linkStopLineVehPerHour`), and mean delay per exiting vehicle (`linkMeanDelayS`) to the JSON).
The ramp table of the report has two modeled columns: all trips on the ramps with any visit to the street (the first definition, kept for comparison with earlier rounds) and the trips from (to) the side named in the targets file with qualified streets resolved to their links (`modelled` and `modelledSide` in the JSON; `nSide` is the trip count of the second).
It prints a markdown report and writes `reports/<area>-<period>-s<scale>-seed<seed>.{md,json}`: stability criteria, vehicles in
network every 5 min, modeled vs observed select-link shares (target blocks resolved from street name, direction and the
two cross streets), ramp shares, top 15 links by delay, top 15 nodes by blocked time (with each signal's cycle and greens at the end of the run), gridlock removals and entry backlog by
location, and flow per direction on the key streets. A full 60-minute run took about 5 s on the original small network; on the current model area (about 27,000 veh/h offered in the PM peak, 1,800 nodes) it takes about 60 s, and runs of different seeds are independent processes, so run them in parallel (three seeds took about 70 s on four cores). The report has a wandering section (per completed car trip: route switches, detour ratio against the shortest distance and against the free-flow route, loops, reversals, share of study-area vehicle-miles driven by trips with a detour above 1.3; rows for all trips, gate to gate, trips with a local end, guided and other drivers) and a reported-patterns section that reads `patterns` in the targets file: (a) local-street vehicle-miles of trips between the surface gates on one side of the ramps and the freeway mainline gates, (b) for each bypass and arterial pair, the share of corridor trips by direction that use the bypass for at least N blocks. Neither has an observed counterpart. `CAL_DUMP_TRIPS=<path>` writes the trips with a reversal or a detour above 1.3 for inspection. `CAL_DUMP_RAMP_TRIPS=<path>` with `CAL_RAMP_LINKS=<link,link,...>` writes one line per completed trip that used one of those links (origin node, destination node, the link, guided, route switches), for the split between two parallel ramps. `CAL_TRACE="<every s>:<from min>:<to min>:<link,link,...>"` prints, for each lane of the listed links, the vehicles, the signal state, the head vehicle's next link, wait and flags, the movement inside the node that holds it (`held by <in link>><out link>`), and the pedestrians at the crosswalk, to stderr. The report also has a per-mode table (cars, cyclists, pedestrians: trips, mean time, crossing delay) and the surrogate-safety counts. `CAL_DUMP_PATH_TRIPS=<path>` with `CAL_PATH_LINKS=<link,link,...>` writes one line per completed trip that used any of those links (uid, origin, destination, guided, then the whole trail), for finding where the cars of a street enter and leave it.

The calibration record with every tuned parameter is `rockridge.record.md`. The demand audit (relevance of the offered trips to the study area, gate by gate, and the cordon check) is written by the demand builder to `data/demand/<area>.audit.md`; see `data/demand/README.md`.

## Ten-seed runs and the assessment (decisions D16 to D18)

Results are judged over the fixed seed list 1 to 10, never chosen. The binary runs them in parallel processes:

```
cargo run --release -p traffic-sim --bin calibrate -- --area rockridge --period pm_peak --minutes 60 --scale 1.0 --seeds 1-10 --jobs 4 [--keep-seeds DIR]
```

It writes `reports/<area>-<period>-s<scale>-seeds1-10.{md,json}` (the stability rule of `acceptance.stability` in the targets file, then every headline metric with mean, standard deviation, min, max and the 95% interval of the mean: removals, backlog, backlog growth, completed trips, arterial speed, cut-through vehicle-miles, each route share and ramp share, each corridor flow) and the first seed in full (`...-seed1.{md,json}`). `--keep-seeds` keeps every seed's report with per-link flows and delays. The stability rule is in `design.md` D16 with the old rule beside it; the judged window is the whole run (the start-up state is described in the record), with the first 10 minutes left out of the flow tables.

Near and far gridlock (round 37, `openspec/changes/archive/2026-11-22-calibration-round-37/design.md`). D16's limit of 1 car an hour cleared from gridlock applies to the area's judged zone: the study area, its bounding streets and the junctions on them, and every node within `judgedZone.bufferM` of them along the network (area config). A car counts as near when the node where it was held (the end of the link it waited on, or the node it was held in) is in the zone. A far car counts too when its blocking chain reaches the zone: at the 5 s snapshot before it was cleared, the links joined by vehicles held at least 60 s by a full exit include one in the zone. Every other far clearing is reported apart, by place, as a known weakness at the model's edges. Each seed's report has a `gridlockZone` section: near, far, far with a chain into the zone, the judged count at half, the same and double the buffer, far places, trips waiting at origins in the zone, and the longest standing queue on each bounding street. The ten-seed summary, `tools/assess.ts` and `tools/cost-loop.ts` judge D16 on that count. The split is read between simulation steps, so a run with it equals one without it, and it lives in the `calibrate` binary, so the simulator fingerprint does not change. An area without `judgedZone`, or a report without the section, counts every clearing.

Intent map (round 21). With `data/demand/<area>.groups.json` present (written by the demand build from the `approachGroups` of the area config), the report and the ten-seed summary add a section that lists, for each counted block and for all residential and service streets of the study area, the through cars per hour (neither trip end in the study area) by origin group and destination group, with the arterial each trip would otherwise use: the boundary streets that the shortest free-flow path runs on near the study area when the study area's local streets are closed (`calibrate/intent.rs`; ignores signals and turn bans). `intentMap` in the targets file lists, per block, the intents the volunteer count and the headline shares imply (veh/h with a range; basis OBSERVED or ASSUMPTION) and the report sets the model beside them. Nothing in the data gives origins and destinations, so the implied intents are inferences from turn counts and freeway shares; the note of each block says how.

`npm run assess` (`tools/assess.ts`) runs the seeds for all periods and writes `<area>.assessment.md`: the stability verdict per period, the route shares with intervals, the ramp via-street shares, the count stations scored on the simulator's link flows (GEH below 5 and the size bands, fitted and held-out; stations come from `data/demand/<area>.stations.json`), a table of GEH below 5 per source and count year (fitted and held out) and the station rule judged on counts of the last five years (`countFit.recency` in the demand config; project lead decision of 2026-11-14) with the older counts' pass rate beside it, the through-car check, and the status the rules prescribe, corridor ratios, and the suggested status. `--noise` also writes `public/data/<area>.noise.json`, the per-link standard deviation of flow over the seeds (integers in units of 0.5 veh/h), which the importer lists as `noise` in `areas.json`. `npm run cost-loop` is the damped feedback loop with the demand fit (`data/demand/README.md`, step 29); its result is `<area>.cost-loop.md`. `tools/route-consistency.ts` compares the router's penalties with the delays the simulator imposes (`<area>.route-consistency.md`).

`npm run cost-loop` (`tools/cost-loop.ts`) feeds the simulator's measured link delays back into the demand fit. `--objective ramp` keeps an iteration only when PM removals stay below 1.0 per hour, the counted off-ramps move toward their counts and the headline error holds; `--no-stop` continues after an unstable iteration; `--resume N` replays the first N iterations from `target/cost-loop`. Round 20 result: no iteration kept (`<area>.cost-loop.md`).

Demand flows may carry `via`, a movement the trip must make (assumed movement flows, an ASSUMPTION listed in the demand provenance; `data/demand/README.md`, steps 51 to 54). The calibrate report counts such a movement like any counted turning movement.

Acceptance criteria as published (sources `[WebTAG-M3.1]`, `[TfL-TMG4]`, `[Aimsun-Manual]` in `docs/references.md`; the table is in `docs/simulator-audit.md`): GEH = sqrt(2 (M - C)^2 / (M + C)); GEH below 5 in more than 85% of cases; within 100 veh/h below 700, within 15% from 700 to 2,700, within 400 above; the guidance says either criterion suffices, so both are reported. The held-out stations are about a quarter of the stations, at least one per corridor, never in the fit that is scored.

## Evidence integrity: split, run manifests, outputs

The held-out stations are a diagnostic holdout: earlier calibration rounds consulted station-level scores, so the figures cannot be called independent validation. Independent validation needs a frozen model and observations no round consulted (new counts or other days), or an outer split that contains the model-selection procedure ([WebTAG-M3.1] appendix C; one counting day does not establish performance on other days, [FHWA-TAT3-2019]). Every assessment says so.

- Split. `npm run data:split` writes `data/demand/<area>.split.json` from station ids, corridors and source observations, never from counts. Stations that share a source observation (both directions and every period of one AADT record or one turning-movement leg, ramps that share a published row) are one group, held or kept whole. Whole-street and turning-movement counts that cover a held block are left out of the cross-validation demand and are not scored. The manifest lists them and the correlated evidence it cannot remove.
- Derived targets. A target computed from a daily total (a Caltrans AADT or ramp ADT) times an assumed peak-hour factor and directional split is not an hourly count. It is in the fit in both views, never held out, left out of the fitted and held-out pass rates of every period and listed in its own table with its hourly equivalent, the simulated mean on both demands and GEH, marked "derived from a daily total, not judged". The thresholds did not change (more than 85%, GEH below 5, [WebTAG-M3.1] [TfL-TMG4]). Every assessment prints the pass counts under the old scope beside the new ones so that it can be compared with earlier ones; on a cross-validation demand that fits the derived targets, the old-scope held-out figure is no longer out of sample. See `data/demand/README.md`, "Derived targets".
- Two demands. `tools/build-demand.ts` builds the shipped demand (all counts) and, with `--view training`, the cross-validation demand with every count-derived step run without the held groups' observations (`target/validation/<area>.demand.json`). Both carry `build` provenance (view, split hash).
- Manifests. Every per-seed report and ten-seed summary of the calibrate binary has a `manifest`: simulator fingerprint and revision, SHA-256 of the network, demand, targets, stations, split and configs, period, scale, seed, minutes, warm-up, window, settings. `tools/assess.ts` needs the exact requested seeds with compatible, current manifests and exits with code 3 (nothing written) when it does not get them. Stability is computed from those runs. After a simulator change every manifest is out of date; `data/README.md`, "When the simulator fingerprint changes", lists the rerun. `--diagnostic` (with `--suffix` or `--no-write`) reports what exists with its real sample size and no verdict.
- Outputs. Without `--suffix` and with `--minutes 60` the run belongs to the published set (`data/calibration/reports`, `<area>.assessment.md`, `public/data/<area>.noise.json`), which is replaced only with `--publish`. Any other run writes its summaries, seed reports, noise file and assessment to a set of its own under `target/assess-variants/<name>` (the assessment keeps its name `<area>.assessment[-<minutes>min][-<suffix>].md`).
- Primitives. The validate binary writes `validation.json` next to `validation.md`. The assessment carries its failed cases and the known deviations of `validation.deviations.json`; a deviation is covered only by a reviewed entry (relevance and follow-up written down), and the status cannot be `calibrated` while an unreviewed failure remains.

Regenerating the evidence after a simulator or data change, in this order:

```
cargo build --release -p traffic-sim --bins
npm run data:split                                           # only when the station set changed; review and commit data/demand/<area>.split.json
npm run data                                                 # network, shipped demand, cross-validation demand, assumptions
cargo run --release -p traffic-sim --bin validate            # validation.md and validation.json
npm run assess -- --publish --noise                          # 3 periods x 10 seeds x 2 demands, writes the published set
```

## Keep rule: is a candidate no worse than the published model?

A calibration round ends with this comparison. Run seeds 1 to 20 of the candidate on both demands (`npm run assess -- --suffix NAME --seeds 1-20 --periods pm_peak,am_peak` keeps them in `target/assess-seeds/60NAME` and `60NAME-cv`), have the same seeds of the published model at hand, and compare:

```
npm run keep-rule -- --baseline target/assess-seeds/60BASE --candidate target/assess-seeds/60NAME --out keep-rule.md
```

- Four lines count recent stations under GEH 5 on the mean flow of all seeds: PM and AM, fitted and held out. Seeds are pooled because a station near GEH 5 changes sides from one set of ten to the next.
- A line is worse when a one-sided bootstrap test over the seed runs gives p < 0.05 for a drop that large [EfronTibshirani1993] [PhipsonSmyth2010]. The report prints the smallest drop that would have counted.
- The candidate may not fail D16, the headline shares or the whole-street traversals where the published model passes them.
- With fewer than 20 seeds on a side there is no verdict.
- Give the published model more seeds than the candidate when you can (`--baseline-seeds 1-60 --candidate-seeds 1-20`). Its runs are needed once per published model, and a baseline station near GEH 5 can hide a loss: round 59 passes against 20 seeds of round 56 and fails against 60.

The rule looks for losses. A candidate that passes may still be no better than the published model, and the report says so.

## Observed arterial travel times

`<area>.travel-times.json` lists arterial segments with observed weekday peak-period speeds from the Alameda CTC level-of-service monitoring: [ACTC-LOS2014] for 2012 and 2014 and [ACTC-LOS2018] for 2016 and 2018 (floating-car runs or commercial probe speeds), and [ACTC-LOS2024] for spring 2022 and spring 2024 (INRIX probe speeds). Telegraph Ave between 51st St and Russell St, Shattuck Ave between 51st St and Alcatraz Ave and College Ave between Miles Ave and Ashby Ave carry all six years. College Ave between Broadway and Miles Ave, Broadway between College Ave and the SR-24 ramps, Claremont Ave southbound between Ashby Ave and Telegraph Ave and Ashby Ave between Telegraph Ave and Domingo Ave carry 2022 and 2024. Each is listed in both directions except Claremont Ave. The 2020 cycle is left out because it was measured in fall 2020, during the pandemic. `tools/assess.ts` finds the links of each segment by street and cross streets, adds the free-flow time and the mean delay per vehicle of every link (seed mean), scales the result to the published segment length and reports it beside the observed years. The years differ by up to a factor of 1.7 on one segment (College Ave northbound, 9.4 to 15.9 mph in the PM), so "inside the observed range" is a weak test. The speeds are a target for reading and are not fitted. They live in their own file because the membership evidence and the run manifests hash the targets file, and a reading-only target should not invalidate them. The `travelTimes` block still in the targets file is an older copy that nothing reads; it goes when the targets file next changes for another reason.

## Validation suite

`validation.md` holds the benchmark of the simulator's own primitives, separate from the area fit. Each case is a tiny synthetic network with saturated demand (cars only unless the case adds pedestrians or cyclists) that measures one quantity against a published range:

```
cargo run --release -p traffic-sim --bin validate                      # prints the table, writes validation.md
cargo run --release -p traffic-sim --bin validate -- --before old.json # adds a before column (JSON from --json of an older build)
cargo test --release -p traffic-sim --test validate                    # regression: no case outside its range except KNOWN_DEVIATIONS
```

The cases are lettered: a saturation flow at a signal, b signalized approach capacity (through, left with and without a pocket, right), c two signals 100 and 200 m apart with fixed and adaptive plans (c5 and c6: vehicles served at a signal with a saturated arterial and a cross street, adaptive against start-up plan), d all-way stop, e two-way stop gap acceptance, f traffic circle entry, g single-lane link capacity, h gate insertion, i motorway lane, exit ramp and off-ramp terminal, j effect of pedestrians and cyclists, k junction traversal. The code is `crates/sim/src/validate.rs`; every expected range names a key of `docs/references.md` or is labeled ASSUMPTION. A run takes a few seconds. Add a case whenever a capacity rule in the simulator changes, and run the suite before tuning demand: a network that jams at half its counted flow has a low primitive somewhere.

## Resident volunteer count, February 25, 2025

`rockridge.volunteer-count-2025-02-25.json` holds the figures of a manual turning-movement
count by more than 50 resident volunteers for the neighborhood working group on Tuesday,
February 25, 2025, from 8 to 9 AM and from 5 to 6 PM. `rockridge.volunteer-count-2025-02-25.notes.md`
lists what was read from images and where the figures disagree. It is the only measured data on
the interior streets. The JSON holds 98 AM and 109 PM directed block volumes (`blocks`), the
entries at the 18 access points, 255 turning movements, the whole-street counts on Colby Street
and Hillegass Avenue, the Alcatraz Avenue exit split, and the queue and signal observations for
Colby Street at Claremont Avenue and Forest Street.

It is one day and one hour per period, so a single figure is good to perhaps 15 to 20 percent
(the sampling error of a count of 160 is about 8 percent by itself, and one day's volume differs
from another's by more than that [FHWA-TAT3-2019]). The demand build reads it as count stations
(`tools/lib/volunteer-count.ts`, section "Twelfth round" of `data/demand/README.md`), the
simulator's flows are scored against the blocks, the entries, the movements and the whole-street
counts in `rockridge.assessment.md`, and `signalObservations` in `data/areas/rockridge.json`
carries the signal timing into the network. The count's hour 5 to 6 PM lies inside the period
window 16:00 to 18:00 of `pm_peak` and 8 to 9 AM inside 7:00 to 9:00 of `am_peak`. The model's
period rate is the hourly rate of the whole window, so the busiest hour of the window can be
somewhat above it. The Oakland and Caltrans counts are peak hours too, so all counts are used as
the hourly rate of their period in the same way. Midday has no interior count.

The route diagrams give separate northbound and southbound counts of vehicles that traveled
the length of Hillegass Avenue and Colby Street. Compare them with simulated trips that
traverse the full ordered route in that direction. A count on one block measures traffic
there. A unique driver who uses any portion of a corridor is a third quantity.

Rounds 39–42 used the whole-street count and a representative block volume to infer a
range for unique through drivers on each corridor. The records for those rounds preserve
their results. The current demand build disables that inferred target. A future fit of
unique through drivers would require an observation of distinct corridor users with both
trip ends outside the study area.

Since round 52 the shipped demand is fitted on simulated membership: the build uses a
membership file only when its recorded input and detector provenance matches the build,
and otherwise reports that it uses static assignment for those stations. The files come
from `tools/membership-loop.ts` (`data/README.md`, "Membership files"). Legacy files lack
the evidence; run `calibrate --select-od` on matching inputs to collect fresh evidence.

Round 55 ran that loop to eight passes; the stop rule never fired and the candidate failed the keep rule. Rounds 53, 54 and 55 failed in a row, and tuning stopped there (`rockridge.record.md`, "Stopping point"). Round 56 (2026-12-01) rebuilt the model after an external audit's fixes changed the simulator: the loop now stops on the pooled shift with fresh seeds each pass, ran its cap of eight passes, and the published model is round 56, with the status calibrated. The loop's default is still three passes.

The router's control delays (signal, all-way stop, minor stop approach, circle) are in `crates/sim/data/node-delays.json`, read by the simulator and by the demand fit. `npx tsx tools/node-delays.ts --dir DIR --seeds 1-3 --write` rewrites them from kept seed reports (`--keep-seeds DIR`) and writes `rockridge.node-delays.md`. `calibrate` reports, in the seed JSON, simulated turning movements and continuous whole-street traversals (`features`, counted at the final detector of each station defined in the demand build) and the plan of every signal with an observed timing (`observedSignals`); `tools/assess.ts` prints them with the interior blocks, the entries by side and Colby Street and Hillegass Avenue block by block.
