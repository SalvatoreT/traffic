## 1. Code

- [x] 1.1 Restore the sim sources, validation bounds and validation outputs of commit 0ecb38d; round 56's inputs unchanged
- [x] 1.2 Release binaries and WASM; fingerprint 487f070f15a4e67ea285b12191615018

## 2. Calibration round 60

- [x] 2.1 Loop dry run, then the membership loop (cap of eight passes)
- [x] 2.2 `npm run data`; ten-seed assessments on seeds 1 to 10 and 11 to 20
- [x] 2.3 Keep rule against round 56; record the round in `data/calibration/rockridge.record.md`
- [x] 2.4 Ask the project lead for the verdict before anything is published (not adopted, 2026-12-14)
- [x] 2.5 Not adopted: revert the sim sources and restore round 56's membership, demand, assessment and noise file
- [x] 2.6 Docs, evidence, archive (the sim code is byte-identical to 6e4af3b, which passed the tests)
