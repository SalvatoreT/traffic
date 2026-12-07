# Change: Convert Caltrans PeMS detector files into per-period hourly volumes

## Why

The ramp targets of the demand fit are Caltrans ramp ADT rows times an assumed peak-hour factor (`ramps.kFactor` 0.09) and assumed period factors. Caltrans PeMS holds hourly volumes from freeway loop detectors, including on- and off-ramp detectors where they exist. Hourly counts for each demand period would replace two assumptions with data wherever a detector covers a ramp. The project lead chose this source on 2026-12-07.

PeMS needs a free account, and its Data Clearinghouse serves files only to a signed-in user. No credential can be stored in the repository or the environment, so a person downloads the files and the pipeline reads them from disk.

## What Changes

- New `tools/pems.ts` (CLI) and `tools/lib/pems.ts` (pure functions): read District 4 station metadata and station-hour files from `data/demand/raw/pems/`, keep the stations inside the model area on the configured routes and lane types, keep weekday hours that pass the quality filter, and write per-station hourly volumes for each demand period plus a weekday hourly profile to `data/demand/raw/pems-<area>.json`, with a coverage report in markdown.
- New settings file `data/demand/<area>.pems.json` (routes, lane types, period hours, weekdays, minimum observed share, months, excluded dates).
- The demand build does not read the output yet. Whether detector volumes replace ramp ADT x K is decided after the coverage report shows which ramps have working detectors.

## Impact

- Affected code: `tools/pems.ts`, `tools/lib/pems.ts`, `tools/pems.test.ts`, `package.json` (script `data:pems`).
- Affected data and docs: `data/demand/rockridge.pems.json` (new; the demand config is not changed, so the demand build and the published fit are unaffected), `data/README.md`, `data/demand/README.md`, `docs/references.md`.
- No change to the network, the demand, the simulator or the published files.
