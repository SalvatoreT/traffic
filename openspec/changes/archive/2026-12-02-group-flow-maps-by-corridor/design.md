## Context

The project lead, on 2026-12-02, after the cards went live: "Can you have the maps be in each of their sections?" Asked which sections, they chose "Group by corridor": a subheading per corridor (Colby St, Hillegass Ave, Southwest streets), each with its own flows' map cards.

## Decisions

### D1. Corridor order

Corridors are ordered by the cars an hour of all their flows in the default period, including flows folded into Smaller flows, so a corridor's place reflects all its traffic. In the Rockridge PM peak that puts the southwest streets first (247 cars an hour), then Colby St (220), then Hillegass Ave (200). Ties fall back to the corridor id. Within a corridor the flows keep the section's order, heaviest first in the default period.

### D2. Headings and anchors

A corridor heading is an `h4` with the anchor `flows-<corridor id>`. Flow cards become `h5` and keep their anchors (`flow-<corridor>-<direction>`), so links shared after the cards went live still work. A card shows only its direction because the heading above names the corridor. The map's text alternative and the link control's label still give the full name, since they are read out of context.

### D3. Streets with the corridor

"Streets in this corridor" is the same for every flow of a corridor, so it moves out of the per-card disclosure to a line under the corridor heading. The disclosure keeps the reasons.

### D4. Smaller flows

Folded flows come from several corridors, so they keep one group at the end with its count, figures per period and the closed list. The line with all through cars follows it.
