import { Fragment, useMemo } from 'react';
import type { AreaBundle, DemandIntent } from '../types';
import type { BaselineIntents } from '../lib/baseline-intents';
import { FOLD_SHARE, CORRIDOR_INTRO, CORRIDOR_TABLE_NOTE, corridorRule, multiSentence, carsText, corridorGroupId, corridorGroups, corridorView, crossingLines, crossingSentences, flowMap, flowMapId, flowMapsIntro, mapPeriod, percentText, reasonsOf, type CorridorDefs, type CorridorPeriod, type CorridorView, type FlowRow } from '../lib/corridors';
import { BASIS_HELP, BASIS_TEXT, describePaths } from '../lib/intents';
import { buildIntentMap } from '../lib/intentmap';
import { ATTRIBUTION } from '../lib/mapexport';
import type { NetIndex } from '../lib/naming';
import { buildBaseMap } from '../lib/picture';
import type { Mode } from '../lib/ramps';
import { AnchorHeading } from './Anchor';
import { IntentMap } from './IntentMap';

export const CORRIDORS_ID = 'where-cars-cut-through';

export type CorridorStatus = 'loading' | 'missing' | 'pending' | 'stale' | 'ok';
const STATUS_NOTE: Record<Exclude<CorridorStatus, 'ok'>, string> = {
  loading: 'Loading today’s through cars by corridor…',
  pending: 'Today’s through cars by corridor appear once the simulation engine has started.',
  missing: 'The stored traffic is not available, so the flows and their maps are not shown.',
  stale: 'The stored traffic was computed for a different version of the model than the one loaded, so the flows and their maps are not shown.',
};

interface Props {
  net: AreaBundle['network']; index: NetIndex; mode: Mode;
  defs: DemandIntent[];
  file: BaselineIntents | null;
  status: CorridorStatus;
  order: string[];
  first: string | undefined;
  periodName: (id: string) => string;
}

const streetList = (defs: CorridorDefs, id: string): string => {
  const c = defs.corridors.find((x) => x.id === id);
  return c ? c.streets.map((s) => (s.part ? `${s.name} (part)` : s.name)).join(', ') : '';
};

function Reasons({ intents, byIntent, order, periodName }: { intents: DemandIntent[]; byIntent: Record<string, number[]>; order: string[]; periodName: (id: string) => string }) {
  return (
    <ul className="flow-reasons">
      {reasonsOf(intents, byIntent, order).map((r) => (
        <li key={r.id}>
          <span className="flow-reason-name">{r.label}</span>
          {r.def && <span className={`badge badge-${r.def.basis}`} title={BASIS_HELP[r.def.basis]}>{BASIS_TEXT[r.def.basis]}</span>}
          <span className="flow-reason-nums"> {order.map((p) => `${periodName(p)} ${carsText(r.vph[p])}`).join(', ')} an hour.</span>
          {r.def?.avoids && <span className="flow-reason-avoids"> Would otherwise use {r.def.avoids}, by the model’s shortest route with the side streets closed.</span>}
        </li>
      ))}
    </ul>
  );
}

/** The section "Where cars cut through": today's through cars under a heading per corridor, busiest first, one card per flow with its cars an hour, a map of its typical path and the reasons behind it in a closed disclosure. */
export function Corridors({ net, index, mode, defs, file, status, order, first, periodName }: Props) {
  const lead = first ?? order[0];
  const cdefs = file?.corridorDefs;
  const periods = file ? Object.fromEntries(Object.entries(file.periods).map(([p, v]) => [p, v.corridors])) : {};
  const view: CorridorView | null = cdefs && lead ? corridorView(cdefs, periods, order, lead) : null;
  const shown = view ? order.filter((p) => periods[p]) : order;
  const base = useMemo(() => buildBaseMap(net), [net]);
  return (
    <section aria-labelledby={CORRIDORS_ID}>
      <AnchorHeading id={CORRIDORS_ID} className="sticky-h" label="Where cars cut through">Where cars cut through</AnchorHeading>
      <p>{CORRIDOR_INTRO}</p>
      <p>{corridorRule()}</p>
      {status !== 'ok' && <p className="muted" role="status">{STATUS_NOTE[status]}</p>}
      {status === 'ok' && !view && <p className="muted">This stored traffic has no flows by corridor yet.</p>}
      {view && cdefs && lead && (
        <>
          <p>{flowMapsIntro(periodName(lead))}</p>
          {corridorGroups(view, lead).map((g) => (
            <div key={g.corridor} className="flow-group">
              <AnchorHeading as="h4" id={corridorGroupId(g.corridor)} label={g.name}>{g.name}</AnchorHeading>
              {streetList(cdefs, g.corridor) && <p className="flow-streets"><strong>Streets in this corridor:</strong> {streetList(cdefs, g.corridor)}.</p>}
              <ul className="reasons flow-cards">
                {g.rows.map((r) => (
                  <FlowCard key={r.key} r={r} defs={defs} net={net} index={index} mode={mode} base={base} order={shown} period={mapPeriod(r, shown, lead)} periodName={periodName} />
                ))}
              </ul>
            </div>
          ))}
          {view.folded.length > 0 && (
            <div className="flow-group flow-folded">
              <h4>Smaller flows</h4>
              <p>{view.folded.length} {view.folded.length === 1 ? 'flow' : 'flows'}, each under {Math.round(FOLD_SHARE * 100)}% of through cars:</p>
              <Nums vph={view.foldedVph} share={view.foldedShare} order={shown} periodName={periodName} />
              <details className="flow-why">
                <summary>What is in the smaller flows</summary>
                <ul className="flow-small">
                  {view.folded.map((r) => (
                    <li key={r.key}>
                      <strong>{r.corridorName}{r.direction ? `, ${r.direction}` : ''}:</strong> {shown.map((p) => `${periodName(p)} ${carsText(r.vph[p] ?? 0)}`).join(', ')} an hour.
                      <Reasons intents={defs} byIntent={r.byIntent} order={shown} periodName={periodName} />
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          )}
          <p className="flow-total"><strong>All through cars:</strong> {shown.map((p) => `${periodName(p)} ${carsText(view.totals[p] ?? 0)}`).join(', ')} an hour.</p>
          <p className="muted small">{CORRIDOR_TABLE_NOTE}</p>
          <Notes cdefs={cdefs} order={shown} lead={lead} periodName={periodName} periods={periods} />
        </>
      )}
    </section>
  );
}

function Nums({ vph, share, order, periodName }: { vph: Record<string, number>; share: Record<string, number>; order: string[]; periodName: (id: string) => string }) {
  return (
    <dl className="reason-nums flow-nums">
      {order.map((p) => (
        <div key={p}>
          <dt>{periodName(p)}</dt>
          <dd><span className="flow-cars">{carsText(vph[p] ?? 0)}</span><span className="sr-only"> cars an hour,</span> <span className="flow-pct">{percentText(share[p] ?? 0)}</span></dd>
        </div>
      ))}
    </dl>
  );
}

function FlowCard({ r, defs, net, index, mode, base, order, period, periodName }: {
  r: FlowRow; defs: DemandIntent[]; net: AreaBundle['network']; index: NetIndex; mode: Mode; base: ReturnType<typeof buildBaseMap>; order: string[]; period: string; periodName: (id: string) => string;
}) {
  const fm = useMemo(() => flowMap(net, index, r, period), [net, index, r, period]);
  const model = useMemo(() => (fm && fm.paths.segments.length ? buildIntentMap(net, index, fm.paths, base, null, fm) : null), [fm, net, index, base]);
  const text = fm ? describePaths(net, index, fm.paths, fm) : '';
  const title = r.direction ? `${r.corridorName}, ${r.direction}` : r.corridorName;
  const widest = fm ? Math.round(fm.paths.maxVph) : 0;
  const name = periodName(period);
  const alt = `${title}. Map of today’s traffic in the ${name}. ${text} The widest line is about ${widest} ${widest === 1 ? 'car' : 'cars'} an hour.`;
  return (
    <li className="reason flow-card">
      <AnchorHeading as="h5" id={flowMapId(r)} label={title}>{r.direction || r.corridorName}</AnchorHeading>
      <Nums vph={r.vph} share={r.share} order={order} periodName={periodName} />
      {model && (
        <figure>
          <IntentMap model={model} mode={mode} alt={alt} />
          <figcaption>
            <p>{text}</p>
            <p className="muted">{name}, today’s traffic. Widest line: {widest} an hour. {ATTRIBUTION}.</p>
          </figcaption>
        </figure>
      )}
      {!model && <p className="muted">{fm ? text : 'No map: the stored traffic has no path for this flow.'}</p>}
      <details className="flow-why">
        <summary>Why these cars are here</summary>
        <Reasons intents={defs} byIntent={r.byIntent} order={order} periodName={periodName} />
      </details>
    </li>
  );
}

function Notes({ cdefs, order, lead, periodName, periods }: { cdefs: CorridorDefs; order: string[]; lead: string; periodName: (id: string) => string; periods: Record<string, CorridorPeriod | undefined> }) {
  const lines = crossingSentences(crossingLines(cdefs, periods, order, lead), order, lead, periodName);
  const multi = multiSentence(cdefs, periods[lead], periodName(lead));
  return (
    <Fragment>
      {multi && <p>{multi}</p>}
      {lines.length > 0 && (
        <div>
          <p>Crossing the study area east to west:</p>
          <ul className="flow-cross">{lines.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      )}
    </Fragment>
  );
}
