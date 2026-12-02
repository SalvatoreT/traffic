## Why

When "Where cars cut through" replaced the reason cards as the first section of the Assumptions tab, the section became a table and the maps went into a closed disclosure further down. The project lead asked on 2026-12-02 for the section to have maps again, like it had earlier. Reviewing the previews, they asked that every line start and end on one of the five border streets, that the arrows be easier to see and fewer, and that each map sit with its own figures.

## What Changes

- Each flow in "Where cars cut through" becomes a card with its cars an hour and share of all through cars for every period, a map of its typical path in the default period, the path in words, and the "Why these cars are here" disclosure. The table goes. Smaller flows are a last card without a map, followed by the total for each period.
- A flow's map draws only its cars' side-street passages, each from the border street they turn off to the border street they rejoin. Lines that do not connect back to a border street at both ends are left out. The From and To labels name the border streets where most passages start and end.
- The static path maps (corridor flows and reasons) draw arrowheads light with a violet outline, wider than the line, and at most one per 220 m on the same street in the same direction.
- `baseline-intents.json` stores, per flow and period, the links of its side-street passages and the nodes where they start and end. `data:results` recomputes a corridor table that lacks them.
- The text page gives each headline flow's typical path in words.

## Impact

- Specs: `simulator-ui` (the section, reason map arrows), `proposals` (the baseline file).
- Code: `tools/lib/cut-corridors.ts`, `tools/precompute-results.ts`, `tools/lib/llms-docs.ts`, `src/lib/corridors.ts`, `src/lib/intents.ts`, `src/lib/intentmap.ts`, `src/lib/baseline-intents.ts`, `src/components/Corridors.tsx`, `src/components/IntentMap.tsx`, `src/components/assumptions.css`.
- Data: regenerated `baseline-intents.json` (three traced hours, no simulator change) and the text pages. Every figure already in the file is unchanged.
