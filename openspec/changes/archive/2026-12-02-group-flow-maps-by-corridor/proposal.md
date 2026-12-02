## Why

After the flow maps landed as one grid of cards, the project lead asked on 2026-12-02 for the maps to sit in their own sections, and chose grouping by corridor. In a single grid, the Colby St, Hillegass Ave and southwest flows are mixed together by size, so a reader can't see one corridor's directions side by side.

## What Changes

- "Where cars cut through" puts each corridor under its own heading, with the corridor's street list under it, then that corridor's flow cards. The corridor with the most through cars in the default period comes first, and flows within it are heaviest first.
- Cards are titled by direction only ("Northbound", "Claremont Ave to Telegraph Ave"). Their anchors, text alternatives and link labels keep the corridor name.
- The street list moves from each card's "Why these cars are here" disclosure to the corridor heading.
- "Smaller flows" becomes its own last group, followed by the total for each period.
- The text page uses the same grouping: a heading per corridor with its streets, and a subheading per flow.

## Impact

- Specs: `simulator-ui` ("Where cars cut through").
- Code: `src/lib/corridors.ts`, `src/components/Corridors.tsx`, `src/components/assumptions.css`, `tools/lib/llms-docs.ts`.
- Data: the text pages are regenerated. No data file changes.
