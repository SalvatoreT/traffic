import type { Network } from '../types';
import { pointAlong } from './geom';
import { pathEnds, pathWidth, type IntentPaths, type RampPoint } from './intents';
import type { NetIndex } from './naming';
import { buildBaseMap, type BaseMap } from './picture';

/** Line widths are drawn at this share of the live map's, because the card's map is a few hundred pixels wide. ASSUMPTION: display scale. */
export const MAP_WIDTH_SCALE = 0.6;
/** Links shorter than this get no direction arrow (m). */
const MIN_ARROW_M = 35;
/** An arrow is left out when one on the same street, pointing the same way, is closer than this (m), so a long heavy line is not crowded with arrows. ASSUMPTION: display spacing. */
export const ARROW_GAP_M = 220;
const SAME_WAY = Math.cos(Math.PI / 6);
const FONT = 11;
const CHAR_W = 0.56;
const MARGIN = 5;

export interface MapLine { link: number; d: string; w: number; vph: number }
export interface MapArrow { x: number; y: number; angle: number; w: number }
export interface MapEnd { kind: 'from' | 'to'; street: string; text: string; x: number; y: number; anchor: 'start' | 'end'; dot: { x: number; y: number } }
/** The freeway ramp of a ramp reason: a point and its label, placed inside the view. */
export interface MapRamp { x: number; y: number; text: string; anchor: 'start' | 'end'; dot: { x: number; y: number } }
export interface IntentMapModel extends BaseMap { lines: MapLine[]; arrows: MapArrow[]; ends: MapEnd[]; ramp: MapRamp | null; maxVph: number; fontSize: number }

const fmt = (v: number) => (Math.round(v * 10) / 10).toString();
const pathOf = (g: [number, number][]) => g.map(([x, y], i) => `${i ? 'L' : 'M'}${fmt(x)} ${fmt(-y)}`).join('');

interface Box { x0: number; x1: number; y0: number; y1: number }
const endBox = (e: MapEnd, size: number): Box => {
  const w = e.text.length * CHAR_W * size;
  return { x0: e.anchor === 'start' ? e.x : e.x - w, x1: e.anchor === 'start' ? e.x + w : e.x, y0: e.y - size, y1: e.y + 0.25 * size };
};
/** Bounding box of a street name drawn along its street: its text box turned by the street's angle, padded a little. */
const nameBox = (n: { text: string; x: number; y: number; angle: number }, size: number, pad: number): Box => {
  const w = n.text.length * CHAR_W * size * 0.95, h = size * 1.2, a = (n.angle * Math.PI) / 180;
  const hw = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2, hh = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * h) / 2;
  return { x0: n.x - hw - pad, x1: n.x + hw + pad, y0: n.y - hh - h * 0.3 - pad, y1: n.y + hh + pad };
};
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Boundary street names that would sit under a From or To label are dropped: the label already names its street, and nothing is drawn over anything else. */
export function keepNames<N extends { text: string; x: number; y: number; angle: number }>(names: N[], ends: MapEnd[], unit: number, size: number): N[] {
  const boxes = ends.map((e) => endBox(e, size));
  return names.filter((n) => !ends.some((e) => e.street === n.text || Math.hypot(n.x - e.dot.x, n.y - e.dot.y) <= 45 * unit)
    && !boxes.some((b) => overlap(nameBox(n, size, 2 * unit), b)));
}

/** The static map of one reason's typical path: the area, quiet streets, boundary names, the path with width by cars an hour, arrows for direction and where it starts and ends. */
/** A named point where a path starts or ends, in the network's meters. */
export interface EndPoint { name: string; x: number; y: number }

export function buildIntentMap(net: Network, idx: NetIndex, paths: IntentPaths, base: BaseMap = buildBaseMap(net), rampAt: RampPoint | null = null, at: { from: EndPoint[]; to: EndPoint[] } | null = null): IntentMapModel {
  const { unit, view } = base;
  // Where both directions of a street are on the path and one is less than half the other, the arrows would face each other: keep the heavier.
  const segs = paths.segments.filter((s) => {
    const r = net.links[s.link].reverse;
    const other = r === null ? undefined : paths.segments.find((t) => t.link === r);
    return !other || s.vph >= 0.5 * other.vph;
  });
  const lines: MapLine[] = [...segs].sort((a, b) => a.vph - b.vph || a.link - b.link).map((s) => ({
    link: s.link, d: pathOf(net.links[s.link].geometry), w: pathWidth(s.vph) * MAP_WIDTH_SCALE * unit, vph: s.vph,
  }));
  const arrows: MapArrow[] = [];
  const placed: { street: string; x: number; y: number; h: number }[] = [];
  for (const s of [...segs].sort((a, b) => b.vph - a.vph || a.link - b.link)) {
    const l = net.links[s.link];
    if (l.length < MIN_ARROW_M) continue;
    const q = pointAlong(l.geometry, l.length / 2);
    const street = l.name.trim();
    if (street && placed.some((p) => p.street === street && Math.cos(p.h - q.heading) >= SAME_WAY && Math.hypot(p.x - q.x, p.y - q.y) < ARROW_GAP_M)) continue;
    placed.push({ street, x: q.x, y: q.y, h: q.heading });
    arrows.push({ x: q.x, y: -q.y, angle: -(q.heading * 180) / Math.PI, w: pathWidth(s.vph) * MAP_WIDTH_SCALE * unit });
  }
  const size = FONT * unit;
  const ends: MapEnd[] = [];
  const place = (kind: 'from' | 'to', name: string, x: number, y: number) => {
    const text = `${kind === 'from' ? 'From' : 'To'} ${name}`;
    const w = text.length * CHAR_W * size;
    const anchor: 'start' | 'end' = x + w + MARGIN * unit > view.x + view.w ? 'end' : 'start';
    const tx = Math.max(view.x + MARGIN * unit + (anchor === 'end' ? w : 0), Math.min(view.x + view.w - MARGIN * unit - (anchor === 'start' ? w : 0), x + (anchor === 'start' ? 7 : -7) * unit));
    const ty = Math.max(view.y + size + MARGIN * unit, Math.min(view.y + view.h - MARGIN * unit, y - 7 * unit));
    ends.push({ kind, street: name, text, x: tx, y: ty, anchor, dot: { x, y } });
  };
  if (at) {
    at.from.slice(0, 1).forEach((f) => place('from', f.name, f.x, -f.y));
    at.to.slice(0, 1).forEach((t) => place('to', t.name, t.x, -t.y));
  } else {
    const e = pathEnds(net, idx, paths);
    const point = (link: number, first: boolean) => { const g = net.links[link].geometry; return first ? g[0] : g[g.length - 1]; };
    e.from.slice(0, 1).forEach((f) => { const [x, y] = point(f.link, true); place('from', f.name, x, -y); });
    e.to.slice(0, 1).forEach((t) => { const [x, y] = point(t.link, false); place('to', t.name, x, -y); });
  }
  let ramp: MapRamp | null = null;
  if (rampAt && rampAt.x >= view.x && rampAt.x <= view.x + view.w && -rampAt.y >= view.y && -rampAt.y <= view.y + view.h) {
    const x = rampAt.x, y = -rampAt.y;
    const w = rampAt.label.length * CHAR_W * size;
    const anchor: 'start' | 'end' = x + w + MARGIN * unit > view.x + view.w ? 'end' : 'start';
    const tx = Math.max(view.x + MARGIN * unit + (anchor === 'end' ? w : 0), Math.min(view.x + view.w - MARGIN * unit - (anchor === 'start' ? w : 0), x + (anchor === 'start' ? 8 : -8) * unit));
    const ty = Math.max(view.y + size + MARGIN * unit, Math.min(view.y + view.h - MARGIN * unit, y + 14 * unit));
    ramp = { x: tx, y: ty, text: rampAt.label, anchor, dot: { x, y } };
  }
  const names = keepNames(base.names, ends, unit, size);
  return { ...base, names, lines, arrows, ends, ramp, maxVph: paths.maxVph, fontSize: size };
}
