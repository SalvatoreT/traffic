## Context

The `llm-friendly` change gave agents text pages, the scenario link format and a local command-line tool, and kept the project lead's rule: no new compute or write path on the public site. An agent that can run Node uses `npm run simulate -- --find` to turn street names into link items. A chat assistant that can only fetch pages has no way to get those items.

On 2026-12-04 the project lead looked at several ways to let an arbitrary Claude or ChatGPT session configure and run simulations: place pages, WebMCP tools in the app, a read-only remote MCP server on the Worker, a remote MCP server that runs scenarios, and precomputed effects of single changes. They chose the place pages with a link-building guide, and kept the rule against server-side runs (user decision, 2026-12-04). The others are not part of this change.

## Goals / Non-Goals

**Goals:**

- A chat agent that can only fetch pages can build a valid scenario link for any change the app offers in the study area and hand it to a person.
- The items on the pages are exactly what the app and `--find` produce for the same place.

**Non-Goals:**

- Running a scenario on the server, or any lookup endpoint.
- Figures for scenarios that have not been run. The agent points to the stored results of the published proposals, or to a local run.
- WebMCP, remote MCP and precomputed single-change effects (deferred by the project lead, 2026-12-04).

## Decisions

**Static pages, not a lookup endpoint.** A `/find?q=` endpoint would be a compute path, which the rule excludes. Chat tools also follow links in pages more reliably than they build query URLs: Claude's fetch tool opens URLs that already appeared in the conversation. So `/llms.txt` links `/places.md`, which links every street page.

**One page per street.** The Rockridge study area has 101 blocks and 57 intersections with 1,703 placeable changes, 539 of them turn bans, about 340 KB of text in all. That is too much for one fetch. Split by its 24 streets, the largest page is Telegraph Avenue's. An intersection is listed on the page of each street that meets there, so one page is enough to work on one street. `/places.md` lists every block and intersection with the page that holds it, so an agent can look up "Colby at 61st" without opening every page.

**The same code as `--find`.** Each street page is built from `blockPlace` and `nodePlace` in `tools/lib/describe-network.ts`, which build the app's own action menus and encode items with the app's encoder. A test decodes every item on every page against the network it was generated from and requires exactly one placed intervention, which is how the app reads a link.

**Wording.** A row names the change in the app's words without repeating the place name, which is already the heading. The app's turn-ban label ("Telegraph Avenue to Telegraph Avenue") does not say which way a car is going, so the pages write the direction of travel and the kind of turn ("northbound on Telegraph Avenue, straight on"), from `compassWord` and `turnKindOf`, the helpers the app already uses for one-way streets and ban groups.

**Today's figures.** A side-street block shows today's all cars and through cars an hour for each period with a stored baseline, aggregated as the "Street by street" table in `/index.md` is, and marked "Out of date" by the same rule when the stored baseline was computed on other inputs. Other blocks show no figures, as in that table.

**Street slugs.** A slug is the street name in lowercase ASCII with every run of other characters turned into one `-` (`colby-street`); a second street with the same slug gets `-2`. The Worker accepts only `/places/<slug>.md` with a slug of lowercase letters, digits and single dashes, and reads `areas/llms/places/<slug>.md`. The upload rule already allows that key. `npm run data:llms` clears its local `places/` folder before writing, so a street that leaves the study area is not in the next manifest. `data:push` does not delete bucket objects, so its old page stays in the bucket, unlinked.

**What the agent is told.** The steps say that opening the link places the changes and runs one simulated hour in the person's browser, or shows stored results for a published proposal, and that the agent does not see that run. For figures it can quote, it points to `/proposals.md` and to a local run.

**Citations.** The pages add no model parameter or effect size, so they cite nothing new.

## Risks / Trade-offs

- [The pages go stale when the network changes] → They are regenerated with the other text pages and carry the network hash in their header; the item round-trip test runs on every generation's network in CI.
- [An agent copies an item wrongly] → The app reports an item it cannot place and opens the link without it, and the steps tell the agent to copy items exactly.
- [Old street pages linger in the bucket after a street leaves the study area] → No page links them, and their header names the network hash they were built from.
