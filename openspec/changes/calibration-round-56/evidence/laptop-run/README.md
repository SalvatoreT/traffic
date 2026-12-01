# Laptop run of calibration round 56

The laptop ran this on 2026-12-01, from 8:41 AM to 10:48 AM Pacific, in a fresh worktree (`.claude/worktrees/traffic-r56`). It started detached at `b24c789` and committed on `salvatoret/audit-round-56`. Nothing was pushed to the data bucket. The laptop used no upload token and sent no `/api/` request.

## Archives

- `publish-data.tar.gz.part-*` (35 parts) holds the files to publish, with paths relative to the repository root: `public/data/rockridge.*.json`, `public/data/areas.json`, `public/data/{results,redistribution,llms,og}`, the cross-validation demand and stations in `target/validation/`, and the two membership files in `target/membership/`. It leaves out `public/data/rockridge-compact.*.json`, which no tool and no entry in `areas.json` reads. Those files stay as the live copies.
- `publish-evidence.tar.gz.part-*` (8 parts) holds `target/round`: logs, the dry run, the loop report, the node priors, the kept seed reports behind the node delays, and the keep-rule diagnostics in `target/round/keep-rule/`. It leaves out the copy of the published set (`pd-before`), the round 52 demand copies (`r52`) and duplicates of final files.
- Both archives are ustar, compressed with `gzip -9 -n` and split with `split -b 190000`. `FILES.txt` gives the path, size, SHA-256 and archive of each file. `SHA256SUMS` covers every file, both reassembled archives and every part. The round trip checked every file. To unpack, run `cat publish-data.tar.gz.part-* | tar -xzf -` from the repository root.
- `../laptop/` has the scripts that ran: `a.zsh` (step 1 and the node-delay measurement), `b1.zsh` (rebuild, network), `b2.zsh` (loop, demand), `c.zsh` (steps 4 to 6), `d.zsh` (after the l1 fix), `e.zsh` (keep-rule diagnostics), `pack.zsh`, `netcmp.cjs` and `kr.cjs`.

## Results

| Item | Value |
| --- | --- |
| Simulator fingerprint | 3142ff3a8f8d129d7e2735334196b44f (7c088723… before the node-delay rewrite) |
| Node delays (s) | signal 9, all-way stop 7, minor stop 14, circle 2 (were 10, 8, 14, 4) |
| Network | cd22055649274c65 (leftLanes on links 1051 and 3898 only) |
| Shipped demand | 83b9ed27ae867ad3 |
| Cross-validation demand | 347ce759f34a873b |
| Membership, shipped / training | 4987cb3e08e58d08 / 817e079b1cdb20a8 |
| Noise | 54ed5b0e18f1b771 |
| Proposals | 15ddebfcb93d3af6 (paired-t-4) |
| Proposals report / seeds file | ca79c90c92df3848 / 4eb0b9ce16adc8b0 |
| Assumptions | 69c383e9fdf4f65b |
| Split | unchanged |

Commits on the branch: `5d05c66` (node delays), `dac2de0` (demand fit reports), `1cd4eb6` (l1 validation bounds, after the validate test failed), `445069b` (assessment, calibration reports, proposals).
