# Traffic: agent guide

A web app that simulates neighborhood traffic as it is today. People try
interventions and compare outcomes. First study area: the Rockridge Trapezoid in
North Oakland, CA (bounded by Telegraph Ave, Alcatraz Ave, College Ave, Claremont Ave and the SR-24 freeway).
The design must generalize to other areas: nothing Rockridge-specific in code, study
areas are data.

## Layout

| Path | What |
| --- | --- |
| `crates/sim` | Simulation core (Rust). Native lib + WASM build. No I/O, deterministic for a given seed. Binaries: `validate` (primitive capacities vs published ranges), `calibrate` (baseline vs observed data). |
| `src/` | React + TypeScript UI (Vite). MapLibre GL rendering; sim runs in a Web Worker. |
| `worker/` | Cloudflare Worker entry (static assets, `/data/*` from R2, authenticated `/api/data/<key>` upload in `worker/upload.ts`). |
| `tools/` | Node/TS data pipeline: OSM import, demand fitting, R2 sync; `simulate.ts` (headless scenario CLI), `download-data.ts`, `build-llms.ts` (text pages for language models). |
| `data/` | Source extracts (OSM, counts) with provenance; `data/areas` study-area configs, `data/calibration` targets, validation and calibration record. |
| `public/data/` | Generated study-area files served to the app. |
| `docs/references.md` | Bibliography. Source of truth for citation keys. |
| `docs/sharded-runs.md` | Runbook for splitting batches across child sessions (`tools/shard.ts`). |
| `docs/scenario-links.md`, `docs/data-files.md`, `docs/run-locally.md` | Guides for agents and visitors; the one source the generated text pages include verbatim. |
| `openspec/` | Specs (current truth) and changes (decision history). |

## Commands

- `npm run dev`: local dev server (Vite + workerd)
- `npm run build`: WASM build, typecheck, production bundle
- `npm test`: Rust unit tests + TS tests
- `npm run data`: regenerate `public/data/*` from `data/*` (the shipped demand and the cross-validation demand, built as the training view of the frozen split)
- `npm run data:split`: freeze the validation split from the station structure into `data/demand/<area>.split.json` (no count value is read); every demand build needs it, and it is re-frozen only when stations change
- `npm run data:cv`: build only the cross-validation demand (`target/validation/<area>.demand.json`)
- `npm run data:fetch`: download source data from its origins
- `npm run data:assumptions`: write the Assumptions tab table from the demand config and fit report
- `npm run data:redistribution`: for each published proposal, trace today and the package on the proposal's seeds and store where the through cars that used each closure go (`public/data/redistribution/<area>/`; needs `npm run wasm`; run after the search, before `data:results`; `--jobs N`, `--only <id>`, `--force`; see `data/README.md`)
- `npm run data:results`: precompute the finished hour of every published proposal for each period (needs `npm run wasm`; see `data/README.md`)
- `npm run simulate -- --link "<url or #v1;...>"`: run one scenario headless and print JSON (`--find "<streets>"` looks up places; needs `npm run wasm` and the data; see `docs/run-locally.md`)
- `npm run shard -- <inputs|assess|explore> ...`: split a heavy batch across child sessions and merge the results (`docs/sharded-runs.md`)
- `npx tsx tools/membership-loop.ts [--dry-run]`: fit demand on the simulator's own route choice for every exported station (round 48; the published model's `simulatedMembership` entry is in `data/demand/<area>.config.json` since round 52, and the earlier `apply-candidate.py` scripts are in the archived changes; needs `calibrate` built and the laptop; `--dry-run` runs nothing)
- `npx tsx tools/turn-ban-sets.ts [--ranked FILE]`: list the entry movements of the study area and write named turn-ban packages as scenario links (`target/turn-bans/packages.{json,md,tsv}`); `FILE` is the log of `explore --check-singles` that ranks the turn-ban candidates (`openspec/changes/archive/2026-11-22-perimeter-turn-bans`)
- `npm run data:download`: fetch the published `/data` files over plain HTTPS (`--all` adds proposals, assumptions, results)
- `npm run data:llms`: write `public/data/llms/*` (`llms.txt`, `llms-full.txt`, `<tab>.md`) from the data and `docs/`; run after `data:results` and before `data:push`
- `npm run data:previews`: write `public/data/og/*` (link-preview cards and `index.json`); run after `data:results` and `data:llms`, before `data:push`
- `npm run data:pull` / `npm run data:push`: sync `data/*` and `public/data/*` with the R2 bucket
- `cargo run --release -p traffic-sim --bin validate`: validation suite (writes `data/calibration/validation.md` and `validation.json`; known deviations are in `data/calibration/validation.deviations.json`)
- `npm run assess -- --publish [--noise]`: ten-seed assessment of the published set; a variant needs `--suffix NAME` (separate output set), a partial or unverifiable run set only `--diagnostic` (no verdict)
- `npm run keep-rule -- --baseline DIR[,DIR] --candidate DIR[,DIR] [--out FILE]`: is a calibration candidate no worse than the published model, beyond seed noise? Reads finished seed runs (at least 20 seeds a side, `DIR-cv` for the cross-validation demand) and runs no simulation (`data/calibration/README.md`, "Keep rule")
- `cargo run --release -p traffic-sim --bin calibrate -- --area rockridge --period pm_peak`: calibration report against observed data
- `cargo run --release -p traffic-sim --bin explore -- --area rockridge --reapply-displacement <proposals.json> [--report FILE]`: apply the displacement pass to a finished proposals file without a search (drops options, renumbers `p1`..`pN`; `data/proposals/README.md`)
- `cargo run --release -p traffic-sim --bin search_bench -- <describe|table|verify|coverage|evidence|reproduce|analyze|confirm> --case FILE`: finite-space proposal-search benchmark; `table` and `confirm` take hours, so run them sharded (`npm run shard -- benchmark`, `docs/sharded-runs.md`, `data/search-benchmark/README.md`)
- `npm run deploy`: build, then `wrangler deploy`

## Publishing data

Git holds nothing large (a pre-commit hook blocks files over 200 KB); data lives in the R2 bucket.
Cloud sessions publish with `NODE_USE_ENV_PROXY=1 TRAFFIC_UPLOAD_URL=<site> npm run data:push`.
The upload secret is a network secret, never an environment variable or a file. See `data/README.md`.

## Calibration

Tuning follows the order in `data/calibration/rockridge.record.md`: validate the simulator's
primitives before tuning demand.

## Model delegation

Use the cheapest model that can do the job well. The lead session orchestrates,
decides architecture and reviews. It does no bulk work itself.

- Haiku (`model: "haiku"`): file search, mechanical edits, renames, formatting,
  running commands and summarizing output, boilerplate, simple docs.
- Sonnet (`model: "sonnet"`): feature implementation against a written spec,
  tests, data wrangling, web/literature research, code review of a diff.
- Lead (most capable model): cross-cutting design, model-science judgment calls,
  interface contracts, debugging that subagents failed at, final review.

Give subagents the spec/contract paths to read rather than restating them, and
run independent work in parallel.

Heavy simulation batches (ten-seed assessments, calibration-round passes, proposal
searches) and diagnostic sweeps of single-seed runs (user decision, 2026-11-19) run on the
user's laptop session whenever it is available, with design,
review and publishing in the cloud session (user decision, 2026-11-18). Fall back to
the cloud container only when the laptop is offline.

## OpenSpec: run the full cycle automatically

Every non-trivial change goes through OpenSpec without asking the user:

1. Propose: `npx openspec new change <kebab-name>`, write `proposal.md`,
   `specs/<capability>/spec.md` deltas, `design.md` (decisions + rationale + citation
   keys), `tasks.md`. Validate with `npx openspec validate <name> --strict --no-interactive`.
2. Apply: implement, ticking tasks in `tasks.md`.
3. Archive: `npx openspec archive <name> --yes` once tests pass; commit the archive
   and updated `openspec/specs/` with the code.

Decisions the user makes in conversation are recorded in the relevant `design.md`.
Trivial fixes (typos, dependency bumps) skip the cycle.

## Research and citations

- Model behavior must trace to published research. Any equation, parameter value or
  effect size in code or specs cites a key from `docs/references.md`
  (e.g. `[Treiber2000]`) in a comment at the point of use or in the spec.
- Never cite from memory: add an entry to `docs/references.md` only after verifying it
  exists (DOI/URL resolves) and tag its verification status.
- Uncalibrated assumptions are labeled as assumptions in code, specs and UI.

## Git

Commit straight to `main` and push; no pull requests unless the user asks (user decision, 2026-11-11).
Commit messages follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
(`feat(sim): …`, `fix(ui): …`, `docs: …`, `chore: …`; `!` / `BREAKING CHANGE:` for breaking
changes) so release notes can be generated. Scopes: `sim`, `ui`, `worker`, `data`, `spec`.

## Writing

Use American English everywhere: prose, UI copy, code identifiers, comments and commit
messages (neighborhood, color, signalized, meters, license). Titles of cited works keep
their original spelling.

All prose a person will read (README and other docs, UI copy, OpenSpec proposals and
designs, commit bodies) goes through the `humanizer` skill
(https://github.com/blader/humanizer) before it is committed. `npm install` fetches it
into `.claude/skills/humanizer/` (not vendored). Subagents that write prose are told to
load `.claude/skills/humanizer/SKILL.md` and apply it. It must not change facts, numbers,
citation keys, or the required structure of OpenSpec spec files.

## Asking the user

When a decision is the user's to make, ask with the question tool (`AskUserQuestion`), with
a recommended option first. Do not leave questions in prose at the end of a message: they
get missed. Keep working on whatever does not depend on the answer.

## Conventions

- Never put the names of private individuals involved in the local effort in the
  repository (code, docs, data, commit messages): residents, organizers, people named in
  email or shared documents, and anyone whose involvement is not already public. Describe
  such sources by role ("resident-provided count data"). Names that are public and easy
  to look up are fine: published authors, the makers of tools and software we cite,
  agencies and companies, and the copyright holder in `LICENSE`.
- Minimal comments; citations are the exception.
- SI units internally (m, s, m/s); convert at the UI boundary.
- UI meets WCAG 2.2 AA: keyboard operable, visible focus, reduced-motion respected,
  color never the only signal, text alternatives for what the map shows.
- Map data © OpenStreetMap contributors (ODbL): keep attribution visible.
