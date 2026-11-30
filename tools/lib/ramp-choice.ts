// Ramp choice made upstream (calibration round 25, ASSUMPTION). No I/O, no street names.
// The simulator picks the off-ramp of a trip from the mainline gate by its own costs, and two ramps whose paths to a destination differ by seconds split such trips on noise and queue
// length. The count fit already decided how each flow divides over the ramps (its static assignment meets the ramp counts and the counts downstream of each ramp terminal), so the builder
// splits every off-ramp flow by those shares and writes the ramp movement as the flow's `via`. The simulator keeps the movement while it costs at most `maxDetour` times the plain route
// and falls back on the flow's other ramps, then on the plain route (see via-detour-fallback). A flow from a mainline gate that already makes an assumed movement makes the ramp first and the
// movement second (`via.then`); the simulator honors each in order with its own tolerance and fallback.

/** An off-ramp: `b` is its last freeway-class link (it ends at the surface node), `from` the node it leaves. */
export interface OffRamp { b: number; from: number }
export interface RampChoiceCfg { enabled: boolean; /** The simulator keeps the ramp while its route costs at most this multiple of the plain route (ASSUMPTION). */ maxDetour: number; /** A ramp that carries less than this share of a flow's trips is ignored and its trips go to the others (ASSUMPTION). */ minShare: number }
/** A movement a flow makes, and the movement it makes after it (two-stage via: the ramp, then the assumed turn). */
export interface RampVia { a: number; b: number; maxDetour?: number; alternatives?: { a: number; b: number }[]; then?: RampVia }
export interface RampFlow { origin: number; destination: number; vehPerHour: number; mode?: string; via?: RampVia }

export interface RampSplit<T> { flows: T[]; /** Flows divided over two ramps or more. */ divided: number; /** Flows that got a ramp movement (divided or not). */ forced: number; /** Volume (veh/h) per ramp link. */ byRamp: Map<number, number> }

/** Per flow, the number of routes loaded and, for each (feeder, ramp) movement, the number of those routes whose first off-ramp link is `b`, entered from `a`. */
export interface RampRoutes { routes: number[]; entries: Map<string, { a: number; b: number; n: number }>[] }

/**
 * Tallies the ramp movement of each loaded route (pass it to the assignment's `onRoute`). Only the first ramp link on a route counts: a later one is the continuation of that ramp
 * (a freeway-class link that passes a surface node), not a second exit. A route that starts on a ramp link has no feeder and makes no ramp movement.
 */
export function rampRouteTally(ramps: OffRamp[], nFlows: number): RampRoutes & { onRoute: (k: number, route: number[]) => void } {
  const rampLinks = new Set(ramps.map((r) => r.b));
  const routes = new Array<number>(nFlows).fill(0);
  const entries = Array.from({ length: nFlows }, () => new Map<string, { a: number; b: number; n: number }>());
  return {
    routes, entries,
    onRoute: (k, route) => {
      routes[k]++;
      const i = route.findIndex((l) => rampLinks.has(l));
      if (i <= 0) return;
      const key = `${route[i - 1]}>${route[i]}`, e = entries[k].get(key);
      if (e) e.n++; else entries[k].set(key, { a: route[i - 1], b: route[i], n: 1 });
    },
  };
}

/**
 * Splits each flow `k` for which `isOffRamp(k)` holds over the ramp movements its loaded routes make (`tally`, from `rampRouteTally`). `volume[k]` is the fitted volume.
 * Each part's via is the feeder and ramp link of its own routes. A flow whose routes use no ramp is returned as it is. A flow that already has a `via` (an assumed movement)
 * gets the ramp as its first movement and keeps its own as the one after it.
 */
export function splitByRamp<T extends RampFlow>(flows: T[], volume: number[], tally: RampRoutes, isOffRamp: (k: number) => boolean, cfg: RampChoiceCfg): RampSplit<T> {
  const out: T[] = [];
  const byRamp = new Map<number, number>();
  let divided = 0, forced = 0;
  flows.forEach((f, k) => {
    const v = volume[k];
    const n = tally.routes[k] ?? 0;
    if (!isOffRamp(k) || !n) { out.push({ ...f, vehPerHour: v }); return; }
    const kept = [...(tally.entries[k]?.values() ?? [])].map((e) => ({ a: e.a, b: e.b, share: e.n / n })).filter((e) => e.share >= cfg.minShare);
    const sum = kept.reduce((s, e) => s + e.share, 0);
    if (!kept.length || sum <= 0) { out.push({ ...f, vehPerHour: v }); return; }
    forced++;
    if (new Set(kept.map((e) => e.b)).size > 1) divided++;
    for (const u of kept) {
      const part = (v * u.share) / sum;
      const alternatives = kept.filter((e) => e !== u).map((e) => ({ a: e.a, b: e.b }));
      out.push({ ...f, vehPerHour: part, via: { a: u.a, b: u.b, maxDetour: cfg.maxDetour, ...(alternatives.length ? { alternatives } : {}), ...(f.via ? { then: f.via } : {}) } });
      byRamp.set(u.b, (byRamp.get(u.b) ?? 0) + part);
    }
  });
  return { flows: out, divided, forced, byRamp };
}

/**
 * The off-ramps of a network: the freeway-class link that ends at the surface node of each off-ramp, with the node it leaves. A freeway-class link that starts at a surface node is
 * the continuation of another ramp (the ramp passes a surface node and goes on), not an exit from the mainline, so it is not an off-ramp.
 */
export function offRampLinks(rampSurfaces: number[], links: { id: number; from: number; to: number; class: string }[], freeway: Set<string>): OffRamp[] {
  const out: OffRamp[] = [];
  const at = new Set(rampSurfaces);
  const surface = new Set<number>();
  for (const l of links) if (!freeway.has(l.class)) { surface.add(l.from); surface.add(l.to); }
  for (const l of links) if (freeway.has(l.class) && at.has(l.to) && !surface.has(l.from)) out.push({ b: l.id, from: l.from });
  return out;
}
