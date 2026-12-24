# Design: PeMS detector volumes

## Context

Ramp targets are `ADT x kFactor x periodFactors[p].volume`, all three assumptions except the ADT [CaltransRampADT]. PeMS (Caltrans Performance Measurement System) archives detector data for the state freeway system; the Data Clearinghouse offers monthly station-hour files per district and station metadata files. Access needs an account.

## Decisions

1. **A person downloads; the tool reads files.** The Clearinghouse uses a form login with a session cookie, which the network proxy cannot fill in, and the repository rules forbid storing a credential in a file or an environment variable. The person saves District 4 station metadata (`d04_text_meta_*.txt`) and station-hour files (`d04_text_station_hour_<YYYY>_<MM>.txt.gz`) under `data/demand/raw/pems/`; `npm run data:push` stores them in R2 under `demand/raw/` like the other raw sources.
2. **Selection.** A station is kept when its metadata places it inside the model bbox padded by `padDeg`, on a route in `routes`, with a lane type in `laneTypes` (default `OR`, `FR`, `ML`). When several metadata files exist, each month uses the latest file dated on or before the month's last day, else the earliest file.
3. **Days and hours.** Days are kept when their weekday is in `weekdays` (default Tuesday to Thursday, the same days the Alameda CTC monitoring uses [ACTC-LOS2024]), they are not a US federal holiday (observed date) and not in `excludeDates`. Each period's hours come from `periodHours` (Rockridge: AM 7 and 8, midday 11 and 12, PM 16 and 17, matching the period labels of the demand config). A period's value is an hourly rate: the mean over its hours.
4. **Quality.** PeMS fills missing samples by imputation and reports the observed share per station-hour. Station-hours with `% Observed` below `minObservedPct` (70, ASSUMPTION) are dropped. A station-period with fewer than `minDays` (10, ASSUMPTION) kept days is reported but carries no value.
5. **Output.** Per station: id, route, direction, lane type, lanes, name, absolute postmile, lat/lon, and per period the mean, median, sample standard deviation and number of kept days of the hourly rate, plus the mean flow for each hour of the day over kept days (a weekday profile for later checks of the period factors). The coverage report lists every kept station, its nearest network ramp link of the freeway class within `matchM` (150 m, ASSUMPTION) and the days kept and dropped by reason.
6. **Settings live in `data/demand/<area>.pems.json`, not the demand config.** The membership evidence and the run manifest hash the demand config, so any edit there makes the published fit stale and calls for a membership loop. The converter reads the demand config only for the bbox, network and freeway class.
7. **No fit change here.** The demand build keeps ADT x K. A later change decides from the coverage report whether a detector volume replaces the ramp's ADT target and how it enters the split.

## Risks

- PeMS ramp detectors are often missing or broken; the report may show few usable ramps. The cost is one converter.
- File formats are read from the Clearinghouse documentation. The parser checks column counts and fails with the file and line on anything else.
