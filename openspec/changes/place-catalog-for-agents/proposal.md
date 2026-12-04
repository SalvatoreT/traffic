## Why

The project lead wants any Claude or ChatGPT chat to be able to set up a simulation and hand a person a link to it. Such a chat can read the text pages but cannot run code. To write a scenario link it needs a link item for each change, and an item holds a 10-character geohash of the place. Today the only way to get one is `npm run simulate -- --find` or computing the geohash from the 1.8 MB network file. A chat agent can do neither reliably.

## What changes

- `npm run data:llms` also writes place pages: `/places.md` and one `/places/<street>.md` for each street with a block or an intersection in the study area. Each street page lists the street's blocks and intersections inside the study area, every change the app offers at each, and the link item for it, from the same code as `--find`. Side-street blocks also show today's cars an hour from the stored baseline.
- `/llms.txt`, `/places.md` and `/llms-full.txt` give the steps for building a scenario link from those pages and handing it to a person. Opening it runs the simulation in that person's browser.
- The Worker serves the new pages from the bucket like the other text pages. A street page that was not published answers 404.
- No endpoint that runs a scenario, and no new write path.

## Capabilities

### New Capabilities

### Modified Capabilities

- `agent-access`: place pages and the link-building steps for agents that cannot run code.

## Impact

- `tools/lib/llms-docs.ts`, `tools/build-llms.ts`, `tools/llms-docs.test.ts`
- `worker/llms.ts`, `worker/llms.test.ts`, `wrangler.jsonc` (`run_worker_first`)
- `docs/scenario-links.md`, `data/README.md`, `README.md`
- Published pages: `areas/llms/places.md` and `areas/llms/places/*.md` in the bucket.
