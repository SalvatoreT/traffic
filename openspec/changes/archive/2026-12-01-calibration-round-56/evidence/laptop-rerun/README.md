# Laptop rerun of round 56 with the calibrated status

The laptop ran this on 2026-12-01 in `.claude/worktrees/traffic-r56`, detached at `77ff8d8` (simulator 3142ff3a8f8d129d7e2735334196b44f). It kept the round-56 `public/data`, `target/validation` and `target/membership`. Nothing was pushed to the data bucket. The laptop used no upload token and sent no `/api/` request.

The rerun had two attempts:

- Attempt 1 (11:47 AM to 12:39 PM Pacific) started the search from the committed seeds file `4eb0b9ce16adc8b0`. Every option figure matched round 56, but the search's bookkeeping did not: the known-package counts, the similarity folding, the origin of p2 and p6, and p2's list of variants. The lead ruled that the rerun must start where round 56 started. Its report is `target/rerun/identity-attempt1.md` and its logs are in `target/rerun/attempt1/` (evidence archive).
- Attempt 2 (12:41 to 1:32 PM) started the search from round 56's starting seeds file, `178302f7d61191c6` (from `b24c789`). It wrote the seeds file back as `4eb0b9ce16adc8b0`, which is the committed file, so the seeds file is not part of this commit.

## Identity check (attempt 2) against round 56

`target/rerun/identity.md` covers 80 files. 9 are identical. Every other difference falls in one of these allowed kinds:

- the calibration status: `computed.calibration` in the proposals file and in the redistribution files, and the calibration block in `areas.json`
- timestamps: `computed` in the results and redistribution files, `generated` in the assumptions file
- `computed.sourceRevision`, which changed from `dac2de05ae3b-dirty` to `77ff8d884497-dirty`. It is dirty because the restored starting seeds file was a working-tree change during the search.
- calibration text in the `llms` pages
- the 13 preview images, re-rendered under new content-hash names, and `og/index.json`, which points to them

`data/proposals/rockridge.md` differs only in its revision, its calibration status, its total wall time and the elapsed seconds on its depth lines. Its evaluation counts are identical.

Hashes: proposals 8045719fca5884ae, network cd22055649274c65, demand 83b9ed27ae867ad3, noise 54ed5b0e18f1b771, assumptions 7026aedba91a1ff5, areas.json 43fc5247b3d87b52.

## Archives

- `publish-data.tar.gz.part-*` (24 parts) holds `public/data/{rockridge.*.json,areas.json,results,redistribution,llms,og}`.
- `publish-evidence.tar.gz.part-*` (1 part) holds `target/rerun`: the logs of both attempts and both identity reports. It leaves out the copy of round 56 in `r56-out`.
- Both archives are ustar, compressed with `gzip -9 -n` and split with `split -b 190000`. `FILES.txt` and `SHA256SUMS` work as in `../laptop-run/`. The round trip checked every file. The scripts are `../laptop/f.zsh`, `f2.zsh`, `pack2.zsh` and `ident.cjs`.
