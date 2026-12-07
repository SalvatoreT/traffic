# Design: 2019 Broadway turning counts

## Context

[CCA-Transport2020] Figure 3 (PDF page 31) gives AM and PM peak-hour volumes by movement at six study intersections, from counts on Tuesday, January 29, 2019 (PDF page 5). The volumes balance exactly between adjacent intersections along Broadway in both periods, so the consultant smoothed them along the corridor. The memo does not name the peak hours.

## Decisions

1. **Five intersections, as Figure 3 gives them.** Broadway Terrace, Clifton St, College Ave, Coronado Ave/St and 51st St/Pleasant Valley Ave enter the count file with the figure's volumes. The project driveway on Clifton St (intersection 6) is left out. The smoothing is accepted: the stations keep the file's tolerance, and the balance is noted in the source record.
2. **Count year 2019.** The recency rule gives an age of 7 years against the reference year 2026, so the stations keep full weight (first band, 10 years). No growth is applied, as for the other counts.
3. **Clifton St without its south leg.** The southbound slip toward College Ave leaves Broadway at the Clifton node, so the south leg's leaving volume would miss the slip's share. The leg is not mapped; the north leg of College Ave counts the same vehicles. The figure draws a stop sign at Clifton St where the network has a signal; the network is not changed here.
4. **College Ave as the west leg.** College Ave meets Broadway at a split junction. Its leg bearing is 357 degrees, but in the figure it is the west approach, so it is labeled eastbound.
5. **A slip link joins a leg only when it reaches another leg of the same count.** With five counts on one corridor, the existing slip rule also picked up a slip that belongs to the next junction (the unnamed southbound Broadway-to-College slip counted on the south leg of Broadway Terrace). The rule now keeps an inbound slip only if it ends on a node of another leg's exit links, and an outbound slip only if it starts on a node of another leg's approach links. The 14 intersections already in the file map to the same stations as before.
6. **Model estimates are not counts.** The memo's turning movements at Thomas Ave / Broadway Terrace, Thomas Ave / Monroe Ave, Broadway / Monroe Ave / Manila Ave, Manila Ave / Bryant Ave and Bryant Ave / College Ave come from StreetLight Data for fall 2019 (PDF page 23). They are kept in `rockridge.intersection-estimates.json`, marked NOT COUNTS, for later comparison with the model; no build step reads them.
7. **Adjacent counts share links.** Broadway links between two counted intersections are the leaving station of one count and the entering station of the next. The file already holds such pairs, and the fit treats them as separate stations.

## Risks

- Smoothed volumes hide the real imbalance between intersections; the tolerance may be tight for a balanced figure.
- New stations shift the hash order of the validation split within the Broadway corridor, so the held-out set changes for that corridor.
- The round may fail the keep rule. Then the counts stay in the file with the source, disabled for the fit, and the record says why.
