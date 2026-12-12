import { describe, expect, it } from 'vitest';
import { buildFixture } from '../src/fixtures/area';
import { buildMockProposals } from '../src/fixtures/proposals';
import { parseProposals } from '../src/lib/proposals';
import { pathOfSlug, slugOf } from '../src/lib/share-path';
import { decodeScenario } from '../src/lib/hash';
import { buildIndex } from '../src/lib/naming';
import { buildPages, currency, demote, examplesMd, linkRefs, placeSlugs, section, streetSlug, streetsSection, table, type LlmsInput } from './lib/llms-docs';
import { UNNAMED } from '../src/lib/naming';

const bundle = buildFixture();
const entry = { ...bundle.entry, calibration: { status: 'uncalibrated' as const, note: 'Not calibrated: a test note.', defaultPeriod: 'am' } };
const HASHES = { network: 'a'.repeat(64), demand: 'b'.repeat(64) };

function input(over: Partial<LlmsInput> = {}, mock: 'fresh' | 'stale' | 'legacy' = 'fresh'): LlmsInput {
  return {
    site: 'https://site.test', repo: 'https://example.test/repo', generated: '2026-01-02T03:04:05Z',
    area: entry, network: bundle.network, demand: bundle.demand, hashes: HASHES, simulator: null, boundary: ['North Edge Ave', { ref: 'CA 1', class: 'motorway' }].map((b) => (typeof b === 'string' ? b : `${b.ref} freeway`)),
    proposals: parseProposals(JSON.stringify(buildMockProposals(bundle.network, { networkHash: HASHES.network.slice(0, 16), demandHash: HASHES.demand.slice(0, 16), calibration: 'uncalibrated' }, mock))),
    assumptions: null, baselines: {}, baselineIntents: null, resultsIndex: null, dataFiles: [],
    docs: { scenarioLinks: '# Scenario links\n\n## Form\n\ntext\n', dataFiles: '# Data files\n\n## Licenses\n\nODbL text.\n', runLocally: '# Run\n\nrun text\n', references: '# Bibliography\n\n## Part\n\n[Key2000] A paper.\n', readme: '# R\n\n## What is and is not calibrated\n\nStated limits.\n\n## Next\n', proposalsReadme: '# P\n\n## What it measures\n\nMeasures.\n\n## Reading the file\n\nReading.\n', license: 'MIT' },
    ...over,
  };
}

describe('markdown helpers', () => {
  it('takes the text under a heading up to the next one of the same level, and demotes headings outside code', () => {
    const md = '# T\n\n## A\n\none\n\n### A1\n\ntwo\n\n## B\n\nthree\n';
    expect(section(md, 'A')).toBe('one\n\n### A1\n\ntwo');
    expect(section(md, 'Missing')).toBe('');
    expect(demote('# H\n```\n# not a heading\n```\n## K', 2)).toBe('### H\n```\n# not a heading\n```\n#### K');
    expect(demote('###### deep', 3)).toBe('###### deep');
  });
  it('writes bibliography Links lines as markdown links and leaves other lines alone', () => {
    const md = '**[K]** A (2000). Title.\nLinks: Title → https://e.org/a#page=2 · DOI → https://doi.org/10.1/x · checked 2026-11-16\nText.';
    expect(linkRefs(md)).toBe('**[K]** A (2000). Title.\nLinks: [Title](https://e.org/a#page=2) · [DOI](https://doi.org/10.1/x)\nText.');
  });
  it('escapes pipes in table cells', () => {
    expect(table(['a'], [['x|y']])).toContain('x\\|y');
  });
});

describe('currency of stored numbers', () => {
  const i = input();
  it('matches by prefix and names what changed', () => {
    expect(currency({ networkHash: HASHES.network, demandHash: HASHES.demand, simulator: 's' }, i)).toEqual({ current: true, reasons: [] });
    expect(currency({ networkHash: 'c'.repeat(64), demandHash: HASHES.demand, simulator: 's' }, i).reasons).toEqual(['the street network has changed']);
    expect(currency({ networkHash: HASHES.network, demandHash: 'c'.repeat(64), simulator: 's' }, { ...i, simulator: 'other' }).reasons).toEqual(['the demand has changed', 'the simulator has changed']);
  });
});

describe('generated pages', () => {
  const pages = buildPages(input());
  it('writes every page', () => {
    expect(Object.keys(pages).filter((n) => !n.startsWith('places/')).sort()).toEqual(['assumptions.md', 'data-files.md', 'index.md', 'llms-full.txt', 'llms.txt', 'methodology.md', 'places.md', 'proposals.md', 'run-locally.md', 'scenario-links.md', 'sources.md']);
  });
  it('follows the llms.txt layout: H1, blockquote summary, sections of links with descriptions', () => {
    const t = pages['llms.txt'];
    expect(t.startsWith('# Traffic: ')).toBe(true);
    expect(t.split('\n')[2].startsWith('> ')).toBe(true);
    expect(t).toMatch(/^## Read first$/m);
    expect(t).toMatch(/^- \[Overview\]\(https:\/\/site\.test\/index\.md\): /m);
    expect(t).toContain('no server-side API');
    expect(t).toContain('https://example.test/repo');
  });
  it('carries the calibration status and the not-a-forecast statement on every page', () => {
    for (const [name, text] of Object.entries(pages)) {
      if (name.endsWith('.md') && ['scenario-links.md', 'data-files.md', 'run-locally.md'].includes(name)) { expect(text).toContain('not a forecast'); continue; }
      expect(text, name).toContain('Preview, not yet calibrated.');
      expect(text, name).toContain('not a forecast');
    }
  });
  it('states what it was generated from and links to the human page and the JSON', () => {
    const p = pages['proposals.md'];
    expect(p).toContain('Generated 2026-01-02');
    expect(p).toContain('`aaaaaaaaaaaaaaaa`');
    expect(p).toContain('<https://site.test/proposals>');
    expect(p).toContain(`<https://site.test/data/${entry.id}.proposals.json>`);
  });
  it('lists every proposal with its labels, link and figures', () => {
    const p = pages['proposals.md'];
    const file = input().proposals!;
    for (const g of file.groups) {
      for (const pr of g.proposals) {
        expect(p).toContain(pr.title);
        expect(p).toContain(`https://site.test/${pr.link.startsWith('#') ? pr.link : `#${pr.link}`}`);
        expect(p).toContain(`Share link: <https://site.test${pathOfSlug(slugOf(g.id, pr.link))}>`);
        for (const iv of pr.interventions) expect(p).toContain(iv.label);
      }
    }
    expect(p).not.toContain('**Out of date.**');
    expect(p).not.toMatch(/pilot|limits\)/);
  });
  it('numbers the options by through cars removed, largest first, and lists variants under their option', () => {
    const p = pages['proposals.md'];
    const heads = [...p.matchAll(/^### (\d+)\. (.+)$/gm)].map((m) => [Number(m[1]), m[2]]);
    expect(heads.map((h) => h[0])).toEqual([1, 2, 3, 4, 5]);
    expect(heads.map((h) => h[1])).toEqual(['Six changes across the interior', 'Four filters and one diverter', 'Three filters and a lower speed limit', 'Two filters and a speed hump', 'One filter on the busiest cut-through block']);
    const one = p.slice(p.indexOf('### 5. '));
    expect(one).toContain('Variants (tweaks of this proposal');
    expect(one).toContain('- Use the filter on the next block instead — through cars an hour 118 → 105 (−11%; mean of 10 runs');
    expect(one).toMatch(/- Use the filter on the next block instead — through cars an hour .*— largest rise in all cars on one block \+37 cars an hour; resident detour \+1\.3 s per requested resident trip: </);
  });
  it('says "Out of date" for a proposals file computed on other inputs, and still shows the numbers', () => {
    const stale = buildPages(input({}, 'stale'))['proposals.md'];
    expect(stale).toContain('**Out of date.**');
    expect(stale).toContain('through cars an hour');
    const changed = buildPages(input({ hashes: { network: 'd'.repeat(64), demand: HASHES.demand } }))['proposals.md'];
    expect(changed).toContain('The street network has changed');
  });
  it('says what each figure is: runs, seeds, the interval, and the largest-increase block apart from the penalty block', () => {
    const p = buildPages(input({ simulator: 'mocksimulator0001' }))['proposals.md'];
    expect(p).not.toContain('**Not verified.**');
    expect(p).toContain('mean of 10 runs (seeds 1 to 10)');
    expect(p).toContain('95% interval');
    expect(p).toContain('the block with the largest increase');
    expect(p).toContain("the block behind the search's ranking penalty");
    expect(p).toContain('Exploratory estimate');
    expect(p).not.toMatch(/block that gains the most/);
  });
  it('is out of date when only the simulator differs, and unverified when the simulator cannot be read or was never recorded', () => {
    expect(buildPages(input({ simulator: 'another-engine' }))['proposals.md']).toContain('The simulator code has changed');
    expect(buildPages(input({ simulator: null }))['proposals.md']).toContain('could not be read here');
    const legacy = buildPages(input({ simulator: 'mocksimulator0001' }, 'legacy'))['proposals.md'];
    expect(legacy).toContain('**Not verified.**');
    expect(legacy).toContain('computed before the simulator version, reporting method and run settings were recorded');
    expect(legacy).toContain('flagged by the search');
    expect(legacy).toContain('No uncertainty interval was recorded');
  });
  it('says so when there is nothing to show', () => {
    const none = buildPages(input({ proposals: null }));
    expect(none['proposals.md']).toContain('No proposals have been computed');
    expect(none['index.md']).toContain('No stored baseline results');
    expect(none['assumptions.md']).toContain('not available for this area');
  });
  it('adds a section for targets derived from daily totals only when the assumptions file lists them', () => {
    const f = { version: 1, area: 'x', generated: 'g', inputs: { demandHash: HASHES.demand }, count: { label: 'c', measured: ['am'], scaled: [] }, movements: [] } as never;
    expect(buildPages(input({ assumptions: f }))['assumptions.md']).not.toContain('Targets derived from daily totals');
    const d = { ...(f as object), derivedTargets: { kFactor: 0.09, rampKFactor: 0.09, inboundShare: { am: 0.58 }, stations: [{ id: 's', label: 'Ashby station', kind: 'caltrans', source: 'caltrans-aadt', year: 2024, targets: { am: 900 } }] } } as never;
    const md = buildPages(input({ assumptions: d }))['assumptions.md'];
    expect(md).toContain('## Targets derived from daily totals');
    expect(md).toContain('derived from a daily total, not judged');
    expect(md).toContain('| Ashby station | caltrans-aadt, 2024 |');
  });
  it('keeps the guide documents verbatim in the full text', () => {
    const full = pages['llms-full.txt'];
    expect(full).toContain('Stated limits.');
    expect(full).toContain('ODbL text.');
    expect(full).toContain('run text');
    expect(full).toContain('## Intervention types');
    expect(full).toContain('No server-side scenario API');
  });
  it('never uses the word owner or a private name', () => {
    for (const text of Object.values(pages)) expect(text).not.toMatch(/\bowner\b/i);
  });
});

describe('worked examples', () => {
  it('are valid for the area: every item decodes and places', () => {
    const md = examplesMd(input());
    const items = [...md.matchAll(/\| ([a-z]{2},[0-9a-z]{10}[^ |]*) \|/g)].map((m) => m[1]);
    expect(items.length).toBeGreaterThanOrEqual(6);
    for (const item of items) {
      const d = decodeScenario(bundle.network, `#v1;a=${bundle.network.id};s=${item}`);
      expect(d.invalid, item).toBe(false);
      expect(d.unplaced, item).toHaveLength(0);
    }
    const link = /`(#v1;[^`]+)`/.exec(md)![1];
    expect(decodeScenario(bundle.network, link).interventions).toHaveLength(2);
  });
});

describe('street-by-street section', () => {
  it('lists blocks with cars an hour from a stored baseline, and marks stale ones', () => {
    const n = bundle.network.links.length;
    const stats = new Float32Array(n * 4);
    const link = bundle.network.links.find((l) => l.inStudyArea)!;
    stats[link.id * 4] = 120; stats[link.id * 4 + 1] = 8; stats[link.id * 4 + 2] = 30;
    const metrics = { time: 3600, cutThrough: { vehiclesPerHour: 5 } } as never;
    const set = (inputs: { networkHash: string; demandHash: string; simulator: string }) => ({ am: { period: 'am', metrics, linkStats: stats, key: 'k', computed: '2026-01-01T00:00:00Z', inputs, seed: 1, seconds: 3600 } });
    const fresh = streetsSection(input({ baselines: set({ networkHash: HASHES.network, demandHash: HASHES.demand, simulator: 's' }) }));
    expect(fresh).toContain('| 120 | 30 |');
    expect(fresh).not.toContain('**Out of date.**');
    const old = streetsSection(input({ baselines: set({ networkHash: HASHES.network, demandHash: 'e'.repeat(64), simulator: 's' }) }));
    expect(old).toContain('**Out of date.**');
    expect(buildIndex(bundle.network).blocks.length).toBeGreaterThan(0);
  });
  it('is part of the overview page and no page or link names the retired Streets page', () => {
    const pages = buildPages(input({}));
    expect(pages['index.md']).toContain('## Street by street');
    expect(pages['streets.md']).toBeUndefined();
    for (const [name, text] of Object.entries(pages)) expect(text, name).not.toMatch(/streets\.md|\/streets\b(?!-)/);
  });
});

describe('place pages', () => {
  const pages = buildPages(input());
  const streetPages = Object.entries(pages).filter(([n]) => n.startsWith('places/'));
  const idx = buildIndex(bundle.network);
  const items = (md: string) => [...md.matchAll(/^\| .* \| `([a-z]{2},[^`]+)` \|$/gm)].map((m) => m[1]);

  it('writes an index and a page per street, each with the standard header', () => {
    expect(pages['places.md']).toBeDefined();
    expect(streetPages.length).toBeGreaterThanOrEqual(1);
    for (const [name, text] of [['places.md', pages['places.md']], ...streetPages]) {
      expect(text.startsWith('# '), name).toBe(true);
      expect(text, name).toContain('not a forecast');
      expect(text, name).toContain('Generated 2026-01-02');
    }
  });
  it('gives every link item of every street page exactly one placed intervention', () => {
    let n = 0;
    for (const [name, md] of streetPages) {
      for (const item of items(md)) {
        const d = decodeScenario(bundle.network, `#v1;s=${item}`);
        expect(d.invalid, `${name} ${item}`).toBe(false);
        expect(d.unplaced, `${name} ${item}`).toHaveLength(0);
        expect(d.interventions, `${name} ${item}`).toHaveLength(1);
        n++;
      }
    }
    expect(n).toBeGreaterThan(0);
  });
  it('lists every study-area block and intersection in the index and on a street page', () => {
    const index = pages['places.md'];
    const all = streetPages.map(([, t]) => t).join('\n');
    idx.blocks.forEach((b) => {
      if (!b.inStudyArea) return;
      expect(index).toContain(`- ${b.label}: [`);
      expect(all).toContain(`### ${b.label}\n`);
    });
    for (const n of idx.intersections) {
      if (!bundle.network.nodes[n].inStudyArea) continue;
      if (idx.nodeStreets[n].every((x) => x === UNNAMED)) continue;
      expect(index).toContain(`- ${idx.nodeName[n]}: [`);
      expect(all).toContain(`### ${idx.nodeName[n]}\n`);
    }
  });
  it('lists an intersection of two named streets on both pages with the same table', () => {
    const tableOf = (md: string, heading: string) => md.split(`### ${heading}\n`)[1].split('\n### ')[0].split('\n## ')[0].split('\n\n').find((b) => b.startsWith('| Change'));
    const n = idx.intersections.find((x) => bundle.network.nodes[x].inStudyArea && idx.nodeStreets[x].filter((s) => s !== UNNAMED).length === 2)!;
    expect(n).toBeDefined();
    const name = idx.nodeName[n];
    const holders = streetPages.filter(([, t]) => t.includes(`### ${name}\n`));
    expect(holders).toHaveLength(2);
    expect(tableOf(holders[0][1], name)).toBe(tableOf(holders[1][1], name));
    expect(holders[0][1]).toContain('Also listed on: [');
  });
  it('words a turn ban by direction of travel and kind of turn', () => {
    const rows = streetPages.flatMap(([, t]) => t.split('\n').filter((l) => l.startsWith('| Turn ban:')));
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r).toMatch(/^\| Turn ban: (north|east|south|west)bound on .+, (left turn onto|right turn onto|U-turn onto|turn onto|straight on to) .+ \| `tb,/);
  });
  it('gives the steps in llms.txt before the page list, and links the places index', () => {
    const t = pages['llms.txt'];
    expect(t.indexOf('## Build a scenario link for someone')).toBeGreaterThan(t.indexOf('## Read first'));
    expect(t.indexOf('## Build a scenario link for someone')).toBeLessThan(t.indexOf('## Pages as text'));
    expect(t).toContain('- [Places](https://site.test/places.md)');
    expect(t).toContain('`am` (');
    expect(t).toContain('no server-side API');
    expect(pages['places.md']).toContain('in the list below');
    expect(pages['llms-full.txt']).toContain('## Build a scenario link for someone');
    expect(pages['llms-full.txt']).toContain('## Streets with place pages');
    expect(pages['llms-full.txt']).not.toContain('### Intersections');
  });
  it('gives a worked example that decodes to two interventions', () => {
    const link = /Example from this area: `([^`]+)`/.exec(pages['llms.txt'])![1];
    expect(link.startsWith('https://site.test/#v1;')).toBe(true);
    expect(decodeScenario(bundle.network, link.replace('https://site.test/', '')).interventions).toHaveLength(2);
  });
  it('makes slugs from street names', () => {
    expect(streetSlug('Unnamed service road off Telegraph Avenue')).toBe('unnamed-service-road-off-telegraph-avenue');
    expect(streetSlug('Rue de l\'Église')).toBe('rue-de-l-eglise');
    expect(streetSlug('  --Colby St.--')).toBe('colby-st');
    expect([...placeSlugs(['B St.', 'B St', 'B-St', 'A']).entries()]).toEqual([['A', 'a'], ['B St', 'b-st'], ['B St.', 'b-st-2'], ['B-St', 'b-st-3']]);
  });
  it('shows no figure line without a stored baseline', () => {
    for (const [, t] of streetPages) expect(t).not.toContain('Today, cars an hour');
  });
  it('shows today\'s figures for a measured block and marks a stale baseline', () => {
    const stats = new Float32Array(bundle.network.links.length * 4);
    const link = bundle.network.links.find((l) => l.inStudyArea && (l.class === 'residential' || l.class === 'service'))!;
    stats[link.id * 4] = 120; stats[link.id * 4 + 1] = 8; stats[link.id * 4 + 2] = 30;
    const metrics = { time: 3600, cutThrough: { vehiclesPerHour: 5 } } as never;
    const set = (demandHash: string) => ({ am: { period: 'am', metrics, linkStats: stats, key: 'k', computed: '2026-01-01T00:00:00Z', inputs: { networkHash: HASHES.network, demandHash, simulator: 's' }, seed: 1, seconds: 3600 } });
    const fresh = Object.entries(buildPages(input({ baselines: set(HASHES.demand) }))).filter(([n]) => n.startsWith('places/')).map(([, t]) => t).join('\n');
    expect(fresh).toMatch(/Today, cars an hour on this block, both directions \(through cars are part of all cars\): .*am .*120 all cars, 30 through cars/i);
    expect(fresh).toContain('stored result `k`');
    expect(fresh).not.toContain('**Out of date.**');
    const stale = Object.entries(buildPages(input({ baselines: set('e'.repeat(64)) }))).filter(([n]) => n.startsWith('places/')).map(([, t]) => t).join('\n');
    expect(stale).toContain('**Out of date.**');
  });
});
