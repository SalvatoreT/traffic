## 1. Converter

- [x] 1.1 Confirm the station-hour and station-metadata file formats against PeMS documentation; record the source in `docs/references.md`
- [x] 1.2 `tools/lib/pems.ts`: parse metadata and station-hour lines, select stations, filter days and hours, aggregate per period and hour of day, match to network ramps
- [x] 1.3 `tools/pems.ts` CLI and `data:pems` script; settings in `data/demand/rockridge.pems.json`
- [x] 1.4 `tools/pems.test.ts` with synthetic files (selection, holidays, observed share, minimum days, malformed line)
- [x] 1.5 Docs: `data/README.md`, `data/demand/README.md` (how to download from the Clearinghouse and where to put the files)

## 2. Data

- [ ] 2.1 Project lead downloads District 4 files (metadata and spring 2024 station-hour months) into `data/demand/raw/pems/`
- [ ] 2.2 Run the converter, review coverage, push the raw files
