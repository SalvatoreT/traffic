## 1. Data

- [x] 1.1 Split each traced through car's route into side-street passages and store per flow the passage links and their start and end nodes (`tools/lib/cut-corridors.ts`).
- [x] 1.2 Recompute a corridor table without passages in `data:results`; accept the new fields when parsing.
- [x] 1.3 Regenerate `baseline-intents.json` with `--baselines-only` and confirm every other figure is unchanged.

## 2. Tab and text page

- [x] 2.1 Draw a flow's passages, drop fragments that do not reach a border street at both ends, and name the ends from the stored nodes (`src/lib/corridors.ts`, `src/lib/intentmap.ts`).
- [x] 2.2 Replace the table with one card per flow: figures for every period, map, path in words, reasons; smaller flows and the total after the cards.
- [x] 2.3 Light arrowheads with a violet outline, thinned to one per 220 m on the same street and heading.
- [x] 2.4 Add each flow's typical path to `assumptions.md`; update `docs/data-files.md` and `data/README.md`.

## 3. Tests and checks

- [x] 3.1 Tests for passages, the fragment rule, end names, the cards and the text page.
- [x] 3.2 `npx vitest run`, typecheck and build.
- [x] 3.3 Screenshots at 1280 px and 390 px in light and dark, reviewed by the project lead before landing.
