## Why

An external audit of the cross-validation (training) view found three ways the held-out evaluation mismeasures the model. The lead reviewed each finding and made the calls recorded in `design.md`.

- The MLK ramp station `ramp on 280` is fitted in the training view to the unadjusted half of a shared Caltrans ADT row (869 veh/h PM). The shipped build subtracts the counted `ix` leg and fits the remainder (190 veh/h PM). The assessment scores the cross-validation demand against the shipped 190, which produced the unexplained GEH of 22.5 (PM) and 31.3 (AM) in the calibration record.
- `tripEnds` sums zero through cars when the training view withholds every whole-street route, because the route stations and their diagrams are gone. Every cut-through car then counts as a local trip end, which inflates the local trip-end scale factors and the out-of-sample residential flows. The entry-count lookup also reads the access-point count before checking whether the entry block is withheld.
- When a whole-street route count is withheld, the training view drops the Colby and Hillegass northbound assumed movements altogether (they looked up the route station only to read its first link), while the movements' own turn counts stay in the fit. Their intent shares also derive from the withheld route count.

## What changes

- The training build writes its own station targets beside the cross-validation demand. The assessment scores the cross-validation column of the derived-target table against them and prints both targets when they differ. The ADT x K ramp station stays in training, as specified; only the reporting changes.
- In the training view, a withheld whole-street route contributes a through volume of 0.5 x min(entry block, exit block) to the trip ends (ASSUMPTION), and the same estimate gives the indirect-through share when no route diagram is eligible. An entry's access-point count is not used when its block is withheld.
- Assumed movements resolve the first link of their whole street from the topology. Each declares the route counts its intent shares derive from (`sharesFrom`). In training, a withheld source keeps the movement and replaces its intents with one neutral intent.

## Impact

- Capability `demand-model`: four requirements change.
- `data/demand/rockridge.config.json` gains `sharesFrom`. Its hash changes, so both membership views and the full round rerun. The shipped demand keeps the same flows, because the first link is the link the route station gave.
- The full round regenerates the files listed in `tasks.md`, section 4. No full demand build ran in this change.
