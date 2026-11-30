// Observed signal timing from the area config (`signalObservations`) attached to the signalized nodes of the network. No I/O.
import type { NetLink, NetNode } from './types';

export interface SignalObservation {
  /** Street names that all meet at the signalized junction. */
  at: string[];
  /** Name of the approach the observation is about (the links of that street that end at the junction). */
  approach: string;
  /** Demand periods the observation holds for. */
  periods: string[];
  /** Omitted with `greenSeconds` when only the phasing was observed (`ownPhase`, no timing sheet): the cycle and greens then follow the flows. */
  cycleSeconds?: number;
  greenSeconds?: number;
  /** [lat, lon] of the signal, when the street names alone match several signals; the nearest matching signal within 80 m is taken. */
  near?: [number, number];
  /** Compass direction of travel of the approach, degrees, when the street arrives from two sides and the observation is about one of them. */
  heading?: number;
  /** The approach has a phase of its own: all its movements run while the opposing approach waits (split phasing, or a protected left turn). */
  ownPhase?: boolean;
  /** Compass direction of travel of another approach at the same signal that this one also has green with: a protected left that leads the opposing through. `greenSeconds` is then this approach's whole through green. */
  runsWithHeading?: number;
  /** Clearance interval (yellow and all-red) after the approach's phase, when the source gives one. When observations of one timing differ, each approach's phase keeps its own. */
  clearanceSeconds?: number;
  /** Observed lane coding: the approach has no left-turn lane (its left turns share a through lane), so the simulator adds no class-rule pocket. An observation may give only this (no timing, no `ownPhase`). */
  noLeftTurnLane?: boolean;
  source: string;
}

const HEADING_TOL = 45;
const NEAR_M = 80;
const angDiff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Attach `signalTiming` to the matching signalized node; returns the observations that matched no node or approach. */
export function applySignalObservations(nodes: NetNode[], links: NetLink[], obs: SignalObservation[], toXY?: (lat: number, lon: number) => [number, number]): string[] {
  const misses: string[] = [];
  const streets = new Map<number, Set<string>>();
  for (const l of links) if (l.name) for (const n of [l.from, l.to]) (streets.get(n) ?? streets.set(n, new Set()).get(n)!).add(l.name);
  for (const o of obs) {
    const hit = nodes.filter((n) => n.control === 'signal' && o.at.every((s) => streets.get(n.id)?.has(s)));
    let node = hit.length === 1 ? hit[0] : null;
    if (o.near && toXY) {
      const [x, y] = toXY(o.near[0], o.near[1]);
      const by = hit.map((n) => ({ n, d: Math.hypot(n.x - x, n.y - y) })).sort((p, q) => p.d - q.d)[0];
      node = by && by.d <= NEAR_M ? by.n : null;
    }
    const laneOnly = o.cycleSeconds === undefined && o.greenSeconds === undefined && !o.ownPhase && o.noLeftTurnLane === true && o.runsWithHeading === undefined && o.clearanceSeconds === undefined;
    if (!laneOnly && ((o.cycleSeconds === undefined) !== (o.greenSeconds === undefined) || (o.greenSeconds === undefined && !o.ownPhase))) { misses.push(`${o.at.join(' / ')} (${o.approach}): an observation without timing must leave out both cycle and green and mark ownPhase, or give only the lane coding`); continue; }
    const ins = node ? links.filter((l) => l.to === node.id && l.name === o.approach && (o.heading === undefined || angDiff(l.toBearing ?? 0, o.heading) <= HEADING_TOL)).map((l) => l.id) : [];
    if (!node || !ins.length) { misses.push(`${o.at.join(' / ')} (${o.approach}): ${hit.length > 1 ? 'several signals match' : !node ? 'no signal matches' : 'no approach link'}`); continue; }
    if (laneOnly) { for (const l of links) if (ins.includes(l.id)) l.noPocket = true; continue; }
    const runsWith = node && o.runsWithHeading !== undefined ? links.filter((l) => l.to === node.id && l.name === o.approach && angDiff(l.toBearing ?? 0, o.runsWithHeading!) <= HEADING_TOL).map((l) => l.id) : [];
    if (o.runsWithHeading !== undefined && !runsWith.length) { misses.push(`${o.at.join(' / ')} (${o.approach}): no approach link to run with`); continue; }
    const green: { links: number[]; greenS: number; ownPhase?: boolean; runsWith?: number[]; clearanceS?: number } = { links: ins, greenS: o.greenSeconds ?? 0, ...(o.ownPhase ? { ownPhase: true } : {}), ...(runsWith.length ? { runsWith } : {}) };
    // Observations of one signal in the same periods and cycle are one timing with several approaches.
    const same = (node.signalTiming ??= []).find((t) => t.cycleS === (o.cycleSeconds ?? 0) && [...t.periods].sort().join() === [...o.periods].sort().join());
    if (same && same.clearanceS !== o.clearanceSeconds) {
      if (o.clearanceSeconds === undefined) { misses.push(`${o.at.join(' / ')} (${o.approach}): no clearance given, but the same timing has ${same.clearanceS} s`); continue; }
      green.clearanceS = o.clearanceSeconds;
    }
    if (o.noLeftTurnLane) for (const l of links) if (ins.includes(l.id)) l.noPocket = true;
    if (same) { same.greens.push(green); if (!same.source.includes(o.source)) same.source += `; ${o.source}`; } else node.signalTiming.push({ periods: o.periods, cycleS: o.cycleSeconds ?? 0, greens: [green], source: o.source, ...(o.clearanceSeconds !== undefined ? { clearanceS: o.clearanceSeconds } : {}) });
  }
  return misses;
}
