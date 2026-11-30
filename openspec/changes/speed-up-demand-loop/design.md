## Context

The membership loop runs `tools/build-demand.ts` twice per pass (shipped and training views) and once more per view at the end. Each build fits three periods one after another on one thread. A period with simulated membership fits twice: once with static membership, to anchor the ceilings (round 49), then with the simulated membership. The fits spend their time in `assignMsa`, which walks a route for every flow on every draw, and in `fitToCounts`. The audit counted about 1.9 billion tuple allocations per build from `MinHeap.pop()` and about 6.6 million `Set`s from the route walks.

The requirement for every item below: the files a build or the loop writes stay byte-identical. That rules out changes to float summation order, tie-breaking order, map insertion order and the set of reloads whose output reaches a report.

## Goals / Non-Goals

**Goals:** shorter wall time for a demand build and for the loop, with identical outputs.

**Non-Goals:** changing the fit, the assignment or the loop's steps; fixing behavior. Bugs seen on the way are reported, not fixed.

## Decisions

1. **Typed-array heap.** `MinHeap` stores keys and values in growable `Float64Array`s. `take()` returns the value and leaves the key in `topKey`, so the Dijkstra loops allocate nothing per pop. The push and sift code compare and swap exactly as before, so the pop order, ties included, is unchanged; `tools/min-heap.test.ts` runs 20,000 random operations with many equal keys against the old array heap. `pop()` stays for the other callers (`network.ts`, `demand-active.ts`).
2. **Stamped visited set.** `walkRoute` and `walkToLink` only ask whether a link was visited. A module-level `Int32Array` with a generation stamp per walk answers the same question without a `Set`.
3. **Per-flow index of member constraints.** `membership()` used to scan every constraint with an explicit membership for every flow. It now builds, once, per flow, the list of (constraint, share) pairs with a share above zero, in constraint order. The per-flow map gets the same keys in the same order, so the triples and every later sum are unchanged.
4. **Static fit returns early.** The static fit is read for its volumes and totals only. It now returns after the fit rounds and skips the shipped and count-only reloads (two `assignMsa` calls per period with simulated membership) and the scoring that follows them. The early return is taken only when the static configuration has no ceilings, which is always the case for the anchoring call.
5. **One worker thread per period.** The periods of a build share no state: the seeding step runs first for every period in order, as before, then each `fitPeriod` call runs in a worker thread with the same arguments, and the results are handled in period order. Structured cloning keeps typed arrays, maps and sets, and their order. The ramp-route tally's `onRoute` callback is dropped from the result before it is posted; nothing reads it after the fit. `FIT_WORKERS=0` runs the fits in the main thread.
6. **Views built side by side from pass 1.** The training build reads the stations file the shipped build writes. On pass 0 that file can change, so the views build in order there. From pass 1 on, the loop already stops if the stations file differs from pass 0's, so both builds start at once and are checked in view order. Both builds now finish before the shipped seed runs start, so from pass 1 the `done` list in the state file has the training build ahead of the shipped runs, and the loop log lists both `start` lines before the checks of either build. A resumed loop still skips exactly the steps in `done`; no other output changes.
7. **Simulator binaries run directly in the loop.** The loop runs `cargo build --release` for `fingerprint` and `pedestrian_routes` once and passes `TRAFFIC_SIM_BIN_DIR=target/release` to the builds, which then skip `cargo run`. Built from the same sources, the binaries print the same output. A standalone build still goes through `cargo run`, so it never runs a stale binary.
8. **Static fit cache in the loop.** The anchoring static fit of a view and period has the same inputs on every pass. With `TRAFFIC_FIT_CACHE` set, the result is stored under a SHA-256 of every argument (sets, maps, typed arrays, `undefined`, `-0` and non-finite numbers encoded so that they cannot collide) and of the source of `tools/lib` and the node delays file. Volumes and totals are stored as Float64 bytes, so a hit returns them bit for bit. The loop puts the cache in `<loop dir>/fit-cache`.

## Dropped

- **Skipping `midday` on intermediate passes.** With one worker per period, `midday` fits beside the two peaks on its own core and adds no wall time on a machine with four or more cores. Skipping it would change the intermediate demand files, which the seed runs and their run-set checks hash, and showing that the pooled files stay identical would take another full loop. Not worth it for no gain.
- **Short-circuiting `reload(vol)` when the BPR factor is 1.** With `alpha` 0 the routes do not depend on `vol`, but `assignMsa` also returns the link volumes and the relative change of the last pass, which depend on `vol`, and the fit report prints that change. Reusing the offered assignment would change the report. The published config also uses `alpha` 0.15 (the measured-delay file that would set it to 0 is not present), so the branch never runs today.
- **`calibrate --seeds` in process with a shared study.** The expensive shared part of a run is the baseline probe in `LoadedCosts`. Its key, `LoadedCosts::probe_config`, keeps the seed, so two seeds never share a probe and sharing it would change the runs. What can be shared is parsing the inputs and resolving the targets, well under a second of a run of about 25 s (60 minutes, `pm_peak`). The membership loop does not use `--seeds` either: it starts one process per seed, each with its own `--select-od` file. The gain does not cover moving about a thousand lines of `main` into a function and keeping every per-seed file and line of output identical.

## Risks / Trade-offs

- [The cache key misses an input] → it hashes every argument of the call and the source of every module in `tools/lib`; nothing else is read. A test checks that sets, maps, `-0`, NaN and `undefined` change the key.
- [A worker posts a result that differs from the in-process one] → structured cloning copies numbers bit for bit; both views were compared byte for byte against the starting commit.
- [The training build reads a file while the shipped build rewrites it] → the two views write disjoint files. The one the training build can read from the shipped build, the stations file, is replaced by an atomic rename with the content the loop's stations check already requires to be unchanged.
