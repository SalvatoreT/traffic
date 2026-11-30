import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { AreaBundle, Intervention, ModeVisibility, Overlay } from '../types';
import { KIND_BIKE, KIND_PED } from '../types';
import { makeProjection, metersPerPixel } from '../lib/projection';
import { pointAtLinkMeters } from '../lib/junctionends';
import { hoverTargets, type Hover } from '../lib/highlight';
import { hitTest, selectionAnchor, type Selection } from '../lib/selection';
import { buildHitGrid } from '../lib/hitgrid';
import { PopoverFrame } from './Popover';
import { MapMenu } from './MapMenu';
import { legendModel, mapSymbols } from '../lib/legend';
import { fitSheetRect } from '../lib/sheet';
import { captionOf, composeImage, drawBadges, EXPORT_SCALE, exportFileName, FORMATS, SIGN_PX, type BadgeMark, type ImageFormat } from '../lib/mapexport';
import { PICTO_PX, pictoElement, pictoOf, rotationOfHeading, symbolOf } from '../lib/signs';
import { speedSign } from '../lib/slowstreet';
import { signOffset, speedSignElement } from '../lib/speedsign';
import { FADE_TIERS, interventionInRegion, REGION_FEATHER_M, type Region } from '../lib/region';
import { REGION_BUFFER_M } from '../lib/area';
import { advance, elapsedSim } from '../lib/extrapolate';
import { divergingStops, mutedColor, quantizeIntensity, rampStops, WIDTH_MAX, WIDTH_MIN, type Mode } from '../lib/ramps';
import { changeMark, linkChangeIntensity, linkIntensity, NO_DATA, type MapView as ChangeView } from '../lib/change';
import { linkStatsView } from '../types';
import type { RouteCheck } from '../lib/throughroutes';
import { CELL_COLORS, CELL_DASHES, ROUTE_COLORS } from '../lib/routestyle';
import { INTENT_COLORS, INTENT_DASH } from '../lib/intents';
import { towardLabel, type NetIndex } from '../lib/naming';
import { hoverLine } from '../lib/hoverline';
import { EARLY_LABEL } from '../lib/run';
import { linkMeasured } from '../lib/scope';
import { describeInterventionFull, interventionPoint } from '../lib/describe';
import { barPx, blockBar, filterLegs, legBars, type Bar } from '../lib/blocked';
import type { SimClient } from '../sim/client';
import {
  boxOfPoints, centerToShow, correctedCamera, fitCamera, hardBounds, insideRect, isAcceptable, minZoomFor, MIN_ZOOM_FLOOR,
  unobscuredRect, type Camera, type GeoBox, type LngLat, type Obstacle, type Rect, type Size,
} from '../lib/viewfit';

maplibregl.setWorkerUrl(workerUrl);

interface Props {
  bundle: AreaBundle;
  index: NetIndex;
  /** The study area plus its buffer: everything the map draws or picks lies inside it. */
  region: Region;
  mode: Mode;
  overlay: Overlay;
  overlayMax: number;
  linkStats: Float32Array | null;
  /** Baseline link stats, used by the change view. */
  baseStats: Float32Array | null;
  view: ChangeView;
  /** Rates on the map are scaled up from the first few simulated minutes. */
  early: boolean;
  client: SimClient | null;
  /** A stored, finished result is shown: no cars or signals are drawn, only the layers and marks. */
  still?: boolean;
  interventions: Intervention[];
  selection: Selection | null;
  /** Through-route overlay: routes and cells drawn only when `show`; `highlight` is drawn either way. */
  routes?: { check: RouteCheck; show: boolean; highlight: string | null };
  /** Typical path of the chosen cut-through intent: links with cars an hour and the line width in pixels. */
  intentPaths?: { link: number; vph: number; w: number }[] | null;
  /** The freeway ramp the chosen reason is keyed by: a labeled point at the surface end of the ramp, in network meters. */
  intentRamp?: { x: number; y: number; label: string } | null;
  /** A place chosen on the map, or null for empty map. */
  onHit(s: Selection | null): void;
  /** Menu shown as a pop-up tied to the selection (wide and mid-width layouts). */
  popover: ReactNode | null;
  visible: boolean;
  /** False when the map is only context: clicks do not select. */
  interactive: boolean;
  /** Transient highlight from the search results. */
  hover: Hover | null;
  reducedMotion: boolean;
  modes: ModeVisibility;
  showBikeNet: boolean;
  /** Which run the lines show, and the period's name, for the exported image's caption. */
  source: 'scenario' | 'baseline';
  periodLabel: string;
  /** The page calls this to download the map as an image; MapView fills it in. */
  exportRef: { current: ((fmt: ImageFormat) => Promise<void>) | null };
  onAnnounce(message: string): void;
}

const STILL_TIME = 3600;
const STILL_FRAME = { time: 0, vehicles: new Float32Array(0), signals: new Uint8Array(0), wall: 0, rate: 0 };

const KIND_STYLE = {
  light: { bg: '#f1efe8', water: '#cfd8e0', minor: '#d8d3c6', major: '#b9b2a0', path: '#cdd5bf', study: '#0b5cad' },
  dark: { bg: '#161b22', water: '#1d2a38', minor: '#2b323c', major: '#3d4654', path: '#27302a', study: '#7db6f5' },
};

// Dashed amber inside a dark (light mode) or light (dark mode) casing: shape and width differ from the solid blue selection.
const HOVER_FILL = { light: '#f5a300', dark: '#ffc94d' };
const HOVER_EDGE = { light: '#1a1a1a', dark: '#ffffff' };
const mutedFor = mutedColor;
/** Streets that are not measured: a thin dashed centerline lighter than the basemap street, no casing and no ramp, so they never read as a measured street with no traffic. */
const CONTEXT = { light: '#faf8f2', dark: '#5f6b7d' };
const contextColor = (mode: Mode): string => CONTEXT[mode];
function ramp(mode: Mode, view: ChangeView = 'scenario'): unknown[] {
  const muted = mutedFor(mode);
  if (view === 'change') {
    const stops = divergingStops(mode).filter((x) => x.t !== 0).flatMap((x) => [x.t, x.color]);
    // Streets with no traffic (-2) and the dead band (0) both draw as thin neutral gray.
    const i0 = stops.indexOf(-0.05);
    stops.splice(i0 + 2, 0, 0, muted);
    return ['interpolate', ['linear'], ['coalesce', ['feature-state', 't'], NO_DATA], NO_DATA, muted, -1.01, muted, ...stops];
  }
  const s = rampStops(mode);
  return ['interpolate', ['linear'], ['coalesce', ['feature-state', 't'], -1],
    -1, s[0], -0.01, s[0], 0, s[0], 0.25, s[1], 0.5, s[2], 0.75, s[3], 1, s[4]];
}
function lineWidth(view: ChangeView): unknown[] {
  if (view === 'change') {
    // Square root of |t|, as in the colors [changeMagnitude]; streets with no traffic (-2) fall past 1.2 and draw thin.
    return ['interpolate', ['linear'], ['sqrt', ['abs', ['coalesce', ['feature-state', 't'], NO_DATA]]], 0, WIDTH_MIN, 1, WIDTH_MAX, 1.2, WIDTH_MIN * 0.8];
  }
  return ['interpolate', ['linear'], ['coalesce', ['feature-state', 't'], -1], -1, WIDTH_MIN * 0.8, 0, WIDTH_MIN, 1, WIDTH_MAX];
}
function widthExpr(view: ChangeView = 'scenario'): unknown[] {
  const w = lineWidth(view);
  return ['interpolate', ['linear'], ['zoom'], 14, ['*', 0.55, w], 18, ['*', 1.5, w]];
}
const casingWidth = (view: ChangeView = 'scenario'): unknown[] => {
  const w = lineWidth(view);
  return ['interpolate', ['linear'], ['zoom'], 14, ['+', 1.2, ['*', 0.55, w]], 18, ['+', 1.8, ['*', 1.5, w]]];
};
const SEL_EDGE = { light: '#ffffff', dark: '#0b1118' };
const OFFSET = ['interpolate', ['linear'], ['zoom'], 14, 1.2, 17, 3.5, 19, 6];

/** Colorblind-safe agent palette (Okabe-Ito derived), checked against both map backgrounds. Shape carries the kind too. */
export const AGENT_COLORS = {
  light: { car: '#1d5fc4', bike: '#00785c', ped: '#a85f00', ring: '#ffffff', tick: '#4a4a4a' },
  dark: { car: '#7db6f5', bike: '#3ddbb0', ped: '#f2b84b', ring: '#0b1118', tick: '#d0d6de' },
};

/** Quiet bike-network hue (muted violet): distinct from the viridis overlay ramp, the agent palette and the basemap. Opacities are design choices, not calibrated values. */
export const BIKENET = {
  light: { color: '#8a5a9e', lane: 0.55, route: 0.45 },
  dark: { color: '#b79ac9', lane: 0.6, route: 0.5 },
};
const bikeOpacity = (base: number, from: number, to: number): never =>
  ['interpolate', ['linear'], ['zoom'], from, 0, to, base] as never;

/** Soft edge: stacked washes of the background color, each a large rectangle with a contour of the region cut out. Their alphas compound to k/N, so the edge goes from clear to opaque over REGION_FEATHER_M. */
const FEATHER_STEPS = 5;
const FADE_ALPHA = [0, 0.3, 0.55, 0.8, 1];
function featherWash(b: AreaBundle, region: Region, k: number) {
  const { lon, lat } = b.network.origin;
  const pr = makeProjection(b.network.origin);
  const d = 0.6;
  const outer: [number, number][] = [[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]];
  const level = REGION_BUFFER_M - (REGION_FEATHER_M * (FEATHER_STEPS - k)) / FEATHER_STEPS;
  const holes = region.contour(level).map((r) => r.map(([x, y]) => pr.toLonLat(x, y)));
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [outer, ...holes] } };
}
const featherAlpha = (k: number) => 1 / (FEATHER_STEPS - k + 1);
/** Basemap and street lines cut to the region once, so nothing outside it is ever drawn. */
function clipData(b: AreaBundle, region: Region) {
  const pr = makeProjection(b.network.origin);
  const toLL = (part: [number, number][]) => part.map(([x, y]) => pr.toLonLat(x, y));
  const base: unknown[] = [];
  for (const f of (b.basemap as unknown as { features: { properties: unknown; geometry: { coordinates: [number, number][] } }[] }).features) {
    const local = f.geometry.coordinates.map(([lo, la]) => pr.toLocal(lo, la));
    for (const part of region.clipLine(local)) base.push({ type: 'Feature', properties: f.properties, geometry: { type: 'LineString', coordinates: toLL(part) } });
  }
  const linkVisible = new Uint8Array(b.network.links.length);
  const links: unknown[] = [];
  for (const l of b.network.links) {
    const parts = region.clipLine(l.geometry);
    if (!parts.length) continue;
    linkVisible[l.id] = 1;
    links.push({
      type: 'Feature', id: l.id, properties: { id: l.id, shade: linkMeasured(l), bikeLane: !!l.bikeLane, bikeRoute: !!l.bikeRoute && !l.bikeLane },
      geometry: parts.length === 1 ? { type: 'LineString', coordinates: toLL(parts[0]) } : { type: 'MultiLineString', coordinates: parts.map(toLL) },
    });
  }
  return { base: { type: 'FeatureCollection', features: base }, links: { type: 'FeatureCollection', features: links }, linkVisible };
}
const BAR_PR = 4;
/** Zoom stops of the bar's size curve: the road-scaled size with a floor is piecewise linear between these. */
const BAR_STOPS = [10, 14, 14.5, 15, 15.5, 16, 17, 18, 22];
/** The bar image is 55 x 15 CSS px at icon-size 1, the 2.2 : 0.6 shape of a bar. */
const BAR_IMG_PX = 55;
/** Dark bar, yellow dashes, white halo in 4 : 3 : 2 thickness, so the pattern shows on either basemap. */
function barImage(): ImageData {
  const w = 55 * BAR_PR, h = 15 * BAR_PR;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#111111'; g.fillRect(0, h * 0.125, w, h * 0.75);
  g.fillStyle = '#ffd43b';
  const dash = h * 0.5 * 1.5;
  for (let x = (w - (2 * 3 - 1) * dash) / 2; x < w - 1; x += 2 * dash) g.fillRect(x, h * 0.25, dash, h * 0.5);
  return g.getImageData(0, 0, w, h);
}
/** A one-way sign turns to point along its street; every other picture stands upright. */
function pictoRotation(iv: Intervention, net: AreaBundle['network']): number | undefined {
  if (iv.type !== 'one_way') return undefined;
  const l = net.links[iv.link];
  return l ? rotationOfHeading(pointAtLinkMeters(l, l.length / 2).heading) : undefined;
}

function setHitsInteractive(markers: maplibregl.Marker[], on: boolean) {
  for (const m of markers) {
    const el = m.getElement();
    if (!el.classList.contains('iv-hit')) continue;
    (el as HTMLButtonElement).disabled = !on;
    if (on) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
  }
}
const lineFeature = (region: Region, pr: ReturnType<typeof makeProjection>, g: [number, number][]) => {
  const parts = region.clipLine(g).map((pt) => pt.map(([x, y]) => pr.toLonLat(x, y)));
  return parts.map((c) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } }));
};
const FRAME_MS = 32; // without extrapolation the vehicle layer redraws at most ~30 Hz
/** Above this multiplier sim frames arrive often enough that extrapolating is unnecessary. */
const EXTRAPOLATE_MAX_RATE = 5;
interface DebugHook { signalBuf?: Uint8Array; signals: number; signalsDrawn: number; positions: Float32Array; draws: number; drawMs: number; frameTime: number; extrapolated: boolean }

/** The region's bounding box as a geographic box. */
function regionGeoBox(region: Region, pr: ReturnType<typeof makeProjection>): GeoBox {
  const { minX, minY, maxX, maxY } = region.bbox;
  const [w, s] = pr.toLonLat(minX, minY), [e, n] = pr.toLonLat(maxX, maxY);
  return { w, s, e, n };
}
const toBounds = (b: GeoBox) => new maplibregl.LngLatBounds([b.w, b.s], [b.e, b.n]);
const PHONE_Q = '(max-width: 719.98px)';
/** Settling waits this long after a gesture or layout change ends, so a new gesture can cancel it. */
const SETTLE_MS = 140;
const GLIDE_MS = 350;
class FitControl implements maplibregl.IControl {
  private el: HTMLDivElement | null = null;
  constructor(private onFit: () => void) {}
  onAdd() {
    const el = document.createElement('div');
    el.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'fit-btn';
    btn.title = 'Fit area'; btn.setAttribute('aria-label', 'Fit area');
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4"/></svg>';
    btn.addEventListener('click', this.onFit);
    el.appendChild(btn);
    this.el = el;
    return el;
  }
  onRemove() { this.el?.remove(); this.el = null; }
}

/** The map's WebGL canvas as pixels at `scale` times its CSS size. Read inside the render event, while the frame is still in the buffer. */
function grabMap(map: maplibregl.Map, w: number, h: number, scale: number): Promise<HTMLCanvasElement> {
  const prev = map.getPixelRatio();
  if (prev !== scale) map.setPixelRatio(scale);
  return new Promise((resolve, reject) => {
    let tries = 0;
    const grab = () => {
      const src = map.getCanvas();
      if (src.width !== Math.round(w * scale) && tries++ < 8) { map.triggerRepaint(); map.once('render', grab); return; }
      try {
        const out = document.createElement('canvas');
        out.width = Math.round(w * scale); out.height = Math.round(h * scale);
        out.getContext('2d')!.drawImage(src, 0, 0, out.width, out.height);
        resolve(out);
      } catch (e) { reject(e); }
      if (prev !== scale) window.setTimeout(() => map.setPixelRatio(prev), 0);
    };
    map.once('render', grab);
    map.triggerRepaint();
  });
}

export function MapView(p: Props) {
  const { bundle, mode, region } = p;
  const proj = useMemo(() => makeProjection(bundle.network.origin), [bundle]);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [hoverText, setHoverText] = useState('');
  const [hoverLink, setHoverLink] = useState<number | null>(null);
  const userMoved = useRef(false);
  const reveal = useRef<(force: boolean) => void>(() => {});
  const grid = useMemo(() => buildHitGrid(bundle.network), [bundle]);
  const live = useRef({ ...p, proj, grid });
  live.current = { ...p, proj, grid };
  const drawReq = useRef(0);
  // What the hover layer last showed, and for which props; the same hit under the same props is not redrawn.
  const hoverRef = useRef<{ link: number | null; node: number | null; props: object | null }>({ link: null, node: null, props: null });
  const markers = useRef<maplibregl.Marker[]>([]);
  const prevT = useRef<Float32Array>(new Float32Array(0));
  const prevView = useRef<ChangeView>('scenario');
  const lastDraw = useRef(0);
  const drawn = useRef<Float32Array>(new Float32Array(0));
  const drawTimer = useRef(0);
  // Direction markers for the largest changes, local meters: x, y, +1 increase / -1 decrease.
  const marks = useRef<number[]>([]);
  // Marked crossings and signal heads in local meters, computed once per area. Those outside the region are dropped.
  const fixtures = useMemo(() => {
    const net = bundle.network;
    const ticks: [number, number, number, number][] = [];
    for (const l of net.links) for (const c of l.crossings ?? []) {
      const p = pointAtLinkMeters(l, c);
      const tr = region.tier(p.x, p.y);
      if (tr) ticks.push([p.x, p.y, p.heading, tr]);
    }
    const sig = new Float32Array(net.links.length * 2);
    const sigTier = new Uint8Array(net.links.length);
    for (const l of net.links) {
      const pp = pointAtLinkMeters(l, Math.max(0, l.length - 5));
      sig[l.id * 2] = pp.x + Math.sin(pp.heading) * 3.5; // right of travel
      sig[l.id * 2 + 1] = pp.y - Math.cos(pp.heading) * 3.5;
      sigTier[l.id] = region.tier(sig[l.id * 2], sig[l.id * 2 + 1]);
    }
    return { ticks, sig, sigTier };
  }, [bundle, region]);
  const clipped = useMemo(() => clipData(bundle, region), [bundle, region]);

  // ---- draw vehicles + signals on overlay canvas
  /** Paints the agents, crossings, change arrows and signals; shared by the live canvas and the image export. */
  const paintOverlay = (g: CanvasRenderingContext2D, w: number, h: number) => {
    const map = mapRef.current, L = live.current;
    const frame = L.still ? STILL_FRAME : L.client?.frame;
    if (!map || !frame || !L.visible) return null;
    const P = L.proj;
    const o = map.project(P.toLonLat(0, 0)), ex = map.project(P.toLonLat(100, 0)), ey = map.project(P.toLonLat(0, 100));
    const ax = (ex.x - o.x) / 100, bx = (ey.x - o.x) / 100, ay = (ex.y - o.y) / 100, by = (ey.y - o.y) / 100;
    const pxPerM = Math.hypot(ax, ay);
    const dark = L.mode === 'dark';
    const C = AGENT_COLORS[L.mode];
    const r = Math.max(2, Math.min(6, 1.2 + pxPerM * 2.2));
    let v = frame.vehicles;
    const animate = !L.reducedMotion && frame.rate > 0 && frame.rate <= EXTRAPOLATE_MAX_RATE;
    if (animate) {
      if (drawn.current.length !== v.length) drawn.current = new Float32Array(v.length);
      advance(v, drawn.current, elapsedSim(performance.timeOrigin + performance.now(), frame.wall, frame.rate));
      v = drawn.current;
    }
    const M = L.modes;
    // One path per kind and fade tier, so each is a single fill and stroke.
    const mk = () => Array.from({ length: FADE_TIERS + 1 }, () => null as Path2D | null);
    const pCar = mk(), pBike = mk(), pPed = mk();
    const path = (set: (Path2D | null)[], t: number) => (set[t] ??= new Path2D());
    const rb = r * 1.25, rp = Math.max(1.3, r * 0.6);
    const bb = L.region.bbox;
    for (let i = 0; i + 5 < v.length; i += 6) {
      const kind = v[i + 4];
      if (kind === KIND_BIKE ? !M.bicycle : kind === KIND_PED ? !M.pedestrian : !M.car) continue;
      const lx = v[i], ly = v[i + 1];
      if (lx < bb.minX || lx > bb.maxX || ly < bb.minY || ly > bb.maxY) continue;
      const sx = o.x + lx * ax + ly * bx, sy = o.y + lx * ay + ly * by;
      if (sx < -10 || sy < -10 || sx > w + 10 || sy > h + 10) continue;
      const tr = L.region.tier(lx, ly);
      if (!tr) continue;
      if (kind === KIND_BIKE) {
        const pp = path(pBike, tr);
        pp.moveTo(sx, sy - rb); pp.lineTo(sx + rb * 0.95, sy + rb * 0.7); pp.lineTo(sx - rb * 0.95, sy + rb * 0.7); pp.closePath();
      } else if (kind === KIND_PED) {
        path(pPed, tr).rect(sx - rp, sy - rp, rp * 2, rp * 2);
      } else {
        const pp = path(pCar, tr);
        pp.moveTo(sx + r, sy); pp.arc(sx, sy, r, 0, Math.PI * 2);
      }
    }
    for (let t = 1; t <= FADE_TIERS; t++) {
      g.globalAlpha = FADE_ALPHA[t];
      g.strokeStyle = C.ring;
      if (pCar[t]) { g.lineWidth = 1; g.fillStyle = C.car; g.fill(pCar[t]!); g.stroke(pCar[t]!); }
      if (pBike[t]) { g.lineWidth = 1; g.fillStyle = C.bike; g.fill(pBike[t]!); g.stroke(pBike[t]!); }
      if (pPed[t]) { g.fillStyle = C.ped; g.lineWidth = 0.8; g.fill(pPed[t]!); g.stroke(pPed[t]!); }
    }
    g.globalAlpha = 1;
    // marked crossings: short ticks across the street, only when zoomed in
    if (M.pedestrian && pxPerM >= 0.8 && fixtures.ticks.length) {
      g.strokeStyle = C.tick; g.lineWidth = 2; g.beginPath();
      const half = Math.max(4, 4 * pxPerM);
      for (const [x, y, hd, tk] of fixtures.ticks) {
        if (tk < 2) continue;
        const sx = o.x + x * ax + y * bx, sy = o.y + x * ay + y * by;
        if (sx < -10 || sy < -10 || sx > w + 10 || sy > h + 10) continue;
        // Across the street: local direction (-sin, cos) mapped to screen.
        const ux = -Math.sin(hd), uy = Math.cos(hd);
        const dx = ux * ax + uy * bx, dy = ux * ay + uy * by;
        const n = Math.hypot(dx, dy) || 1;
        g.moveTo(sx - (dx / n) * half, sy - (dy / n) * half); g.lineTo(sx + (dx / n) * half, sy + (dy / n) * half);
      }
      g.stroke();
    }
    // largest changes: arrow up for an increase, down for a decrease, so direction does not rest on color
    if (L.view === 'change' && marks.current.length) {
      const m = marks.current, hs = Math.max(3.5, Math.min(6, 2.5 + pxPerM * 1.2));
      g.lineWidth = 1.2; g.strokeStyle = '#0b1118'; g.fillStyle = '#ffffff';
      g.beginPath();
      for (let i = 0; i < m.length; i += 3) {
        const sx = o.x + m[i] * ax + m[i + 1] * bx, sy = o.y + m[i] * ay + m[i + 1] * by;
        if (sx < -10 || sy < -10 || sx > w + 10 || sy > h + 10) continue;
        const d = m[i + 2] > 0 ? -1 : 1;
        g.moveTo(sx, sy + d * hs); g.lineTo(sx + hs, sy - d * hs * 0.7); g.lineTo(sx - hs, sy - d * hs * 0.7); g.closePath();
      }
      g.fill(); g.stroke();
    }
    // signals: green = open ring, yellow = triangle, red = filled square
    const net = L.bundle.network, sg = frame.signals;
    const sz = Math.max(4, Math.min(7, 3 + pxPerM * 1.6));
    let sigDrawn = 0, sigTotal = 0;
    for (let li = 0; li < sg.length && li < net.links.length; li++) {
      const st = sg[li];
      if (!st) continue;
      sigTotal++;
      const stier = fixtures.sigTier[li];
      if (!stier) continue;
      const x = fixtures.sig[li * 2], y = fixtures.sig[li * 2 + 1];
      const sx = o.x + x * ax + y * bx, sy = o.y + x * ay + y * by;
      if (sx < -10 || sy < -10 || sx > w + 10 || sy > h + 10) continue;
      sigDrawn++;
      g.globalAlpha = FADE_ALPHA[stier];
      g.lineWidth = 2;
      if (st === 1) { g.strokeStyle = '#1f9d55'; g.fillStyle = dark ? '#0b1118' : '#fff'; g.beginPath(); g.arc(sx, sy, sz, 0, 7); g.fill(); g.stroke(); }
      else if (st === 2) { g.strokeStyle = dark ? '#fff' : '#1a1a1a'; g.fillStyle = '#f5c400'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx, sy - sz); g.lineTo(sx + sz, sy + sz * 0.8); g.lineTo(sx - sz, sy + sz * 0.8); g.closePath(); g.fill(); g.stroke(); }
      else { g.strokeStyle = dark ? '#fff' : '#1a1a1a'; g.fillStyle = '#d62728'; g.lineWidth = 1.2; g.beginPath(); g.rect(sx - sz * 0.85, sy - sz * 0.85, sz * 1.7, sz * 1.7); g.fill(); g.stroke(); }
    }
    g.globalAlpha = 1;
    return { v, sg, sigTotal, sigDrawn, animate, frame };
  };
  const draw = () => {
    drawReq.current = 0;
    const t0 = performance.now();
    lastDraw.current = t0;
    const cv = canvas.current;
    if (!mapRef.current || !cv) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const r = paintOverlay(g, w, h);
    if (!r) return;
    const { v, sg, sigTotal, sigDrawn, animate, frame } = r;
    if (new URLSearchParams(location.search).has('debug')) {
      const dbg = ((window as unknown as { __trafficDebug?: DebugHook }).__trafficDebug ??= { signals: 0, signalsDrawn: 0, positions: v, draws: 0, drawMs: 0, frameTime: 0, extrapolated: false });
      dbg.positions = v; dbg.signalBuf = sg; dbg.signals = sigTotal; dbg.signalsDrawn = sigDrawn; dbg.draws++; dbg.drawMs += performance.now() - t0; dbg.frameTime = frame.time; dbg.extrapolated = animate;
    }
    if (animate) schedule();
  };
  const schedule = () => { if (!drawReq.current) drawReq.current = requestAnimationFrame(draw); };
  // New sim frames arrive faster than a map needs; map moves still redraw at once through `schedule`.
  const scheduleFrame = () => {
    const f = live.current.client?.frame;
    if (f && !live.current.reducedMotion && f.rate > 0 && f.rate <= EXTRAPOLATE_MAX_RATE) { schedule(); return; }
    const wait = FRAME_MS - (performance.now() - lastDraw.current);
    if (wait <= 0) schedule();
    else if (!drawTimer.current) drawTimer.current = window.setTimeout(() => { drawTimer.current = 0; schedule(); }, wait);
  };

  // ---- create map once
  useEffect(() => {
    const el = box.current!;
    const b = bundle;
    const map = new maplibregl.Map({
      container: el,
      style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': KIND_STYLE.light.bg } }] },
      center: b.entry.center, zoom: Math.min(b.entry.zoom, 14.5), minZoom: MIN_ZOOM_FLOOR, maxZoom: 19.5,
      attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 0,
      canvasContextAttributes: { antialias: true },
    } as maplibregl.MapOptions);
    mapRef.current = map;
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __trafficMap?: unknown }).__trafficMap = map;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ring = (b.network.studyArea ?? []) as LngLat[];
    const studyBox = ring.length >= 3 ? boxOfPoints(ring) : null;
    const regionBox = regionGeoBox(region, proj);
    const originalOf = (e: unknown) => (e as { originalEvent?: unknown }).originalEvent;

    // The part of the canvas no overlay covers right now. The toolbar, the legend and the sheet count at their collapsed sizes,
    // so expanding any of them does not move the view.
    const measure = (sheetOverride?: number): { size: Size; unob: Rect } | null => {
      const cr = el.getBoundingClientRect();
      if (cr.width < 50 || cr.height < 50) return null;
      const obs: Obstacle[] = [];
      const area = el.parentElement;
      const barEl = document.querySelector<HTMLElement>('.toolbar');
      const barBox = barEl?.getBoundingClientRect();
      const slotBox = barEl?.closest('.bar-slot')?.getBoundingClientRect();
      const over = barBox && slotBox ? Math.max(0, barBox.bottom - slotBox.bottom) : 0;
      const bar = barBox && { left: barBox.left, right: barBox.right, top: barBox.top, bottom: barBox.bottom - over, height: barBox.height - over };
      if (bar && bar.height > 0 && bar.bottom > cr.top + 1 && bar.top < cr.bottom) obs.push({ rect: bar, edge: 'top' });
      const row = area?.querySelector('.legend-row')?.getBoundingClientRect();
      let rowTop = cr.bottom;
      if (row && row.height) { rowTop = row.top; obs.push({ rect: row, edge: 'bottom' }); }
      const attr = el.querySelector('.maplibregl-ctrl-attrib')?.getBoundingClientRect();
      if (attr && attr.height) obs.push({ rect: { left: cr.left, right: cr.right, top: rowTop - attr.height, bottom: rowTop }, edge: 'bottom' });
      const ctrls = el.querySelector('.maplibregl-ctrl-top-right')?.getBoundingClientRect();
      if (ctrls && ctrls.width) obs.push({ rect: ctrls, edge: 'right' });
      if (window.matchMedia(PHONE_Q).matches) {
        const r = fitSheetRect(cr.left, cr.right, window.innerHeight);
        if (sheetOverride) r.top = window.innerHeight - sheetOverride;
        obs.push({ rect: r, edge: 'bottom' });
      }
      return { size: { w: cr.width, h: cr.height }, unob: unobscuredRect(cr, obs) };
    };
    const camera = (): Camera => ({ center: [map.getCenter().lng, map.getCenter().lat], zoom: map.getZoom() });
    // Zoom range and the generous outer limit follow the layout; the soft limit itself is applied when a gesture ends.
    const applyLimits = (m: { size: Size; unob: Rect }) => {
      const minZ = minZoomFor(regionBox, m.size, m.unob);
      map.setMinZoom(minZ);
      map.setMaxBounds(toBounds(hardBounds(regionBox, minZ, m.size)));
      map.fire('zoom'); // refreshes the zoom buttons' disabled state
    };
    let fitted = false, lastSize = '';
    const fitTo = (m: { size: Size; unob: Rect }, animate: boolean) => {
      applyLimits(m);
      if (!studyBox) return;
      const cam = fitCamera(studyBox, m.size, m.unob);
      fitted = true;
      userMoved.current = false;
      if (animate && !reduce) map.easeTo({ center: cam.center, zoom: cam.zoom, duration: 400, essential: false });
      else map.jumpTo({ center: cam.center, zoom: cam.zoom });
    };
    const fitNow = (animate: boolean) => { const m = measure(); if (m) fitTo(m, animate); };
    const hiddenNow = (m: { unob: Rect }) => ring.some((pt) => !insideRect(map.project(pt as [number, number]), m.unob, 1));

    let down = 0, userGesture = false, gliding = false, timer = 0;
    const gestureActive = () => down > 0 || userGesture || !!document.querySelector('.sheet.dragging');
    const cancelSettle = () => { window.clearTimeout(timer); timer = 0; if (gliding) { gliding = false; map.stop(); } };
    const settle = () => {
      const m = measure();
      if (!m) return;
      const c = camera(), t = correctedCamera(c, m.size, m.unob, regionBox);
      if (t === c) return;
      if (reduce) { map.jumpTo({ center: t.center }); return; }
      gliding = true;
      map.easeTo({ center: t.center, duration: GLIDE_MS, essential: false });
    };
    const later = (fn: () => void) => { window.clearTimeout(timer); timer = window.setTimeout(fn, SETTLE_MS); };
    const onSettled = () => {
      if (gestureActive()) { later(onSettled); return; }
      settle();
    };
    const onLayout = () => {
      if (gestureActive()) { later(onLayout); return; }
      const m = measure();
      if (!m) return;
      const key = `${Math.round(m.size.w)}x${Math.round(m.size.h)}`;
      const resized = key !== lastSize;
      lastSize = key;
      applyLimits(m);
      if (!userMoved.current && (resized || !fitted || hiddenNow(m))) fitTo(m, false);
      else settle();
    };
    const layoutLater = () => later(onLayout);
    if (new URLSearchParams(location.search).has('debug')) {
      (window as unknown as { __trafficView?: unknown }).__trafficView = {
        measure: () => measure(), ring, regionBox, minZoom: () => map.getMinZoom(),
        acceptable: () => { const m = measure(); return !!m && isAcceptable(camera(), m.size, m.unob, regionBox); },
        userMoved: () => userMoved.current,
        zoom: () => map.getZoom(),
        project: (p: [number, number]) => { const q = map.project(p); return { x: q.x, y: q.y }; },
      };
    }
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({
      compact: false,
      customAttribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',
    }), 'bottom-right');
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new FitControl(() => { cancelSettle(); fitNow(true); }), 'top-right');
    map.on('movestart', (e) => { if (originalOf(e)) { userMoved.current = true; userGesture = true; cancelSettle(); } });
    // A pop-up whose place has been dragged out of view closes rather than clinging to the edge.
    map.on('moveend', (e) => {
      gliding = false;
      if (originalOf(e)) userGesture = false;
      else if (userGesture && !map.isMoving()) userGesture = false;
      later(onSettled);
      const L = live.current;
      if (!originalOf(e) || !L.selection || !L.popover) return;
      const [x, y] = selectionAnchor(L.bundle.network, L.index, L.selection);
      const pt = map.project(L.proj.toLonLat(x, y)), c = map.getContainer();
      if (pt.x < 0 || pt.y < 0 || pt.x > c.clientWidth || pt.y > c.clientHeight) L.onHit(null);
    });
    const press = () => { down++; cancelSettle(); };
    const release = () => { down = Math.max(0, down - 1); };
    el.addEventListener('pointerdown', press, { capture: true });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    reveal.current = (force) => {
      const L = live.current;
      if (!L.selection) return;
      const [x, y] = selectionAnchor(L.bundle.network, L.index, L.selection);
      const ll = L.proj.toLonLat(x, y);
      const m = measure(L.selection.via !== 'search' ? Math.round(window.innerHeight * 0.5) : undefined);
      if (!m) return;
      const pt = map.project(ll), inset = 56, u = m.unob;
      const inside = pt.x >= u.left + inset && pt.y >= u.top + inset && pt.x <= u.right - inset && pt.y <= u.bottom - inset;
      if (force || !inside) {
        userMoved.current = true;
        map.easeTo({ center: centerToShow(ll, map.getZoom(), m.size, m.unob), duration: reduce ? 0 : 350, essential: false });
      }
    };
    fitNow(false);
    lastSize = (() => { const m = measure(); return m ? `${Math.round(m.size.w)}x${Math.round(m.size.h)}` : ''; })();
    const cv = map.getCanvas();
    cv.setAttribute('aria-label', `Map of ${b.network.name}. Streets, cars, bicycles, pedestrians and signals. Select a street or an intersection by clicking it, or find it by name in the Scenario panel.`);

    map.on('load', () => {
      const pr = makeProjection(b.network.origin);
      map.addSource('basemap', { type: 'geojson', data: clipped.base as never });
      map.addSource('study', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [b.network.studyArea] } } });
      map.addSource('links', { type: 'geojson', data: clipped.links as never });
      map.addSource('hover', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addSource('blocked', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addSource('place-hover', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addSource('selection', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      for (const id of ['cells', 'routes', 'route-hi', 'intent-paths']) map.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      const K = KIND_STYLE.light;
      const major = ['match', ['get', 'kind'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false] as never;
      map.addLayer({ id: 'base-paths', type: 'line', source: 'basemap', filter: ['match', ['get', 'kind'], ['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'track'], true, false],
        paint: { 'line-color': K.path, 'line-width': 1, 'line-dasharray': [2, 2] } });
      map.addLayer({ id: 'base-lines', type: 'line', source: 'basemap', filter: ['!', ['match', ['get', 'kind'], ['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'track'], true, false]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['case', major, K.major, K.minor], 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.6, 18, ['case', major, 9, 5]] } });
      map.addLayer({ id: 'study-fill', type: 'fill', source: 'study', paint: { 'fill-color': K.study, 'fill-opacity': 0.05 } });
      map.addLayer({ id: 'study-line', type: 'line', source: 'study', paint: { 'line-color': K.study, 'line-width': 2, 'line-dasharray': [4, 3] } });
      // Selected block: a wide outline plus accent band under the street, so the street's own color stays readable.
      map.addLayer({ id: 'sel-edge', type: 'line', source: 'selection', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': SEL_EDGE[mode], 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 13, 18, 22] as never, 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'sel-band', type: 'line', source: 'selection', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': K.study, 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 9, 18, 17] as never, 'line-offset': OFFSET as never } });
      // Cells: a wide tinted band under the streets. Each cell gets its own dash pattern as well as its own hue.
      CELL_DASHES.forEach((dash, k) => map.addLayer({ id: `cells-${k}`, type: 'line', source: 'cells', filter: ['==', ['get', 'pat'], k],
        layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-opacity': 0.55, 'line-dasharray': dash as never, 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 9, 18, 22] as never } }));
      map.addLayer({ id: 'links-context', type: 'line', source: 'links', filter: ['!', ['get', 'shade']] as never, layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: { 'line-color': contextColor(live.current.mode), 'line-dasharray': [2, 2.5] as never, 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.7, 18, 1.6] as never, 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'links-casing', type: 'line', source: 'links', filter: ['get', 'shade'] as never, layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: { 'line-color': mode === 'dark' ? '#0b1118' : '#ffffff', 'line-opacity': 0.85, 'line-width': casingWidth(live.current.view) as never, 'line-offset': OFFSET as never } });
      const bikeVis = live.current.showBikeNet ? 'visible' : 'none';
      const BN = BIKENET[live.current.mode];
      map.addLayer({ id: 'bike-route', type: 'line', source: 'links', filter: ['get', 'bikeRoute'] as never,
        layout: { 'line-cap': 'butt', 'line-join': 'round', visibility: bikeVis },
        paint: { 'line-color': BN.color, 'line-opacity': bikeOpacity(BN.route, 13, 14.5), 'line-dasharray': [2.5, 2.5], 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 1.3, 18, 2.6] as never, 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'bike-lane', type: 'line', source: 'links', filter: ['get', 'bikeLane'] as never,
        layout: { 'line-cap': 'butt', 'line-join': 'round', visibility: bikeVis },
        paint: { 'line-color': BN.color, 'line-opacity': bikeOpacity(BN.lane, 11.5, 14), 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 1.5, 18, 3] as never, 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'links', type: 'line', source: 'links', filter: ['get', 'shade'] as never, layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: { 'line-color': ramp(mode, live.current.view) as never, 'line-width': widthExpr(live.current.view) as never, 'line-offset': OFFSET as never } });
      // Barrier bars sit at a map point and turn with the street. Their size follows the road casing's own zoom stops, so they shrink with the roads.
      map.addImage('barrier-bar', barImage(), { pixelRatio: BAR_PR });
      const barSize = (z: number) => barPx(z).length / BAR_IMG_PX;
      map.addLayer({ id: 'blocked-bars', type: 'symbol', source: 'blocked',
        layout: { 'icon-image': 'barrier-bar', 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map',
          'icon-allow-overlap': true, 'icon-ignore-placement': true,
          'icon-size': ['interpolate', ['linear'], ['zoom'], ...BAR_STOPS.flatMap((z) => [z, barSize(z)])] as never } });
      const RC = ROUTE_COLORS[live.current.mode];
      const routeWidth = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], 14, a, 18, b] as never;
      map.addLayer({ id: 'routes-casing', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': RC.casing, 'line-width': routeWidth(5.5, 11), 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'routes', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': RC.line, 'line-width': routeWidth(3, 6), 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'route-hi-casing', type: 'line', source: 'route-hi', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': RC.hiCasing, 'line-width': routeWidth(11, 20), 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'route-hi', type: 'line', source: 'route-hi', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': RC.hi, 'line-width': routeWidth(7, 13), 'line-offset': OFFSET as never } });
      const IC = INTENT_COLORS[live.current.mode];
      const intentWidth = (f: number) => ['interpolate', ['linear'], ['zoom'], 14, ['*', ['get', 'w'], f], 18, ['*', ['get', 'w'], 2 * f]] as never;
      map.addLayer({ id: 'intent-casing', type: 'line', source: 'intent-paths', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': IC.casing, 'line-width': intentWidth(1.5), 'line-opacity': 0.9, 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'intent-line', type: 'line', source: 'intent-paths', layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: { 'line-color': IC.line, 'line-dasharray': INTENT_DASH as never, 'line-width': intentWidth(1), 'line-opacity': 0.92, 'line-offset': OFFSET as never } });
      for (let k = 1; k <= FEATHER_STEPS; k++) {
        map.addSource(`feather-${k}`, { type: 'geojson', data: featherWash(b, region, k) as never });
        map.addLayer({ id: `feather-${k}`, type: 'fill', source: `feather-${k}`, paint: { 'fill-color': K.bg, 'fill-opacity': featherAlpha(k), 'fill-antialias': false } });
      }
      map.addLayer({ id: 'sel-node-edge', type: 'circle', source: 'selection', filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-radius': 15, 'circle-color': K.study, 'circle-opacity': 0.18, 'circle-stroke-color': SEL_EDGE[mode], 'circle-stroke-width': 9 } });
      map.addLayer({ id: 'sel-node', type: 'circle', source: 'selection', filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-radius': 15, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': K.study, 'circle-stroke-width': 4 } });
      map.addLayer({ id: 'hover-node', type: 'circle', source: 'hover', filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-radius': 13, 'circle-color': K.study, 'circle-opacity': 0.25, 'circle-stroke-color': K.study, 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.7 } });
      map.addLayer({ id: 'hover', type: 'line', source: 'hover', layout: { 'line-cap': 'round' },
        paint: { 'line-color': K.study, 'line-width': 7, 'line-opacity': 0.55, 'line-offset': OFFSET as never } });
      map.addLayer({ id: 'place-hover-casing', type: 'line', source: 'place-hover', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': HOVER_EDGE.light, 'line-width': 14, 'line-opacity': 0.95 } });
      map.addLayer({ id: 'place-hover-line', type: 'line', source: 'place-hover', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': HOVER_FILL.light, 'line-width': 8, 'line-dasharray': [2, 1] } });
      map.addLayer({ id: 'place-hover-node', type: 'circle', source: 'place-hover', filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-radius': 17, 'circle-color': HOVER_FILL.light, 'circle-opacity': 0.5, 'circle-stroke-color': HOVER_EDGE.light, 'circle-stroke-width': 5 } });
      map.once('idle', () => setReady(true));
    });
    map.on('move', schedule);
    map.on('resize', schedule);
    const ro = new ResizeObserver(() => { map.resize(); layoutLater(); schedule(); });
    ro.observe(el);
    const watched = ['.toolbar', '.legend-row', '.maplibregl-ctrl-top-right', '.maplibregl-ctrl-attrib']
      .map((q) => (q === '.toolbar' ? document : el.parentElement ?? document).querySelector(q)).filter((n): n is Element => !!n);
    watched.forEach((n) => ro.observe(n));
    return () => {
      ro.disconnect(); window.clearTimeout(timer);
      el.removeEventListener('pointerdown', press, { capture: true });
      window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release);
      markers.current.forEach((m) => m.remove()); map.remove(); mapRef.current = null; setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle]);

  // ---- theme
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const apply = () => {
    const K = KIND_STYLE[mode];
    const major = ['match', ['get', 'kind'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false] as never;
    map.setPaintProperty('bg', 'background-color', K.bg);
    map.setPaintProperty('base-paths', 'line-color', K.path);
    map.setPaintProperty('base-lines', 'line-color', ['case', major, K.major, K.minor]);
    for (let k = 1; k <= FEATHER_STEPS; k++) map.setPaintProperty(`feather-${k}`, 'fill-color', K.bg);
    map.setPaintProperty('study-fill', 'fill-color', K.study);
    map.setPaintProperty('study-line', 'line-color', K.study);
    map.setPaintProperty('place-hover-casing', 'line-color', HOVER_EDGE[mode]);
    map.setPaintProperty('place-hover-line', 'line-color', HOVER_FILL[mode]);
    map.setPaintProperty('place-hover-node', 'circle-color', HOVER_FILL[mode]);
    map.setPaintProperty('place-hover-node', 'circle-stroke-color', HOVER_EDGE[mode]);
    map.setPaintProperty('hover', 'line-color', K.study);
    map.setPaintProperty('hover-node', 'circle-color', K.study);
    map.setPaintProperty('hover-node', 'circle-stroke-color', K.study);
    map.setPaintProperty('sel-band', 'line-color', K.study);
    map.setPaintProperty('sel-edge', 'line-color', SEL_EDGE[mode]);
    map.setPaintProperty('sel-node', 'circle-stroke-color', K.study);
    map.setPaintProperty('sel-node-edge', 'circle-color', K.study);
    map.setPaintProperty('sel-node-edge', 'circle-stroke-color', SEL_EDGE[mode]);
    map.setPaintProperty('links-casing', 'line-color', mode === 'dark' ? '#0b1118' : '#ffffff');
    map.setPaintProperty('links', 'line-color', ramp(mode, live.current.view) as never);
    map.setPaintProperty('links-context', 'line-color', contextColor(mode));
    map.setPaintProperty('bike-lane', 'line-color', BIKENET[mode].color);
    map.setPaintProperty('bike-route', 'line-color', BIKENET[mode].color);
    map.setPaintProperty('bike-lane', 'line-opacity', bikeOpacity(BIKENET[mode].lane, 11.5, 14));
    map.setPaintProperty('bike-route', 'line-opacity', bikeOpacity(BIKENET[mode].route, 13, 14.5));
    };
    try { apply(); } catch { map.once('idle', () => { try { apply(); } catch { /* theme applies on next change */ } }); }
    schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, ready]);

  // ---- through routes and cells
  const rt = p.routes;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const net = bundle.network;
    const empty = { type: 'FeatureCollection', features: [] as unknown[] };
    const line = (ids: number[], props: Record<string, unknown>) => ids.map((id) => ({
      type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: net.links[id].geometry.map(([x, y]) => proj.toLonLat(x, y)) },
    }));
    const set = (id: string, data: unknown) => (map.getSource(id) as maplibregl.GeoJSONSource | undefined)?.setData(data as never);
    const CC = CELL_COLORS[mode], RC = ROUTE_COLORS[mode];
    set('cells', rt?.show ? { ...empty, features: rt.check.cells.flatMap((c, i) => line(c.links, { color: CC[i % CC.length], pat: i % CELL_DASHES.length })) } : empty);
    set('routes', rt?.show ? { ...empty, features: rt.check.routes.flatMap((r) => line(r.links, {})) } : empty);
    const hot = rt?.highlight ? rt.check.routes.find((r) => r.id === rt.highlight) : undefined;
    set('route-hi', hot ? { ...empty, features: line(hot.links, {}) } : empty);
    try {
      map.setPaintProperty('routes-casing', 'line-color', RC.casing);
      map.setPaintProperty('routes', 'line-color', RC.line);
      map.setPaintProperty('route-hi-casing', 'line-color', RC.hiCasing);
      map.setPaintProperty('route-hi', 'line-color', RC.hi);
    } catch { /* layers exist once the map has loaded */ }
  }, [rt?.check, rt?.show, rt?.highlight, mode, ready, bundle, proj]); // eslint-disable-line

  // ---- typical path of the chosen cut-through intent
  const ip = p.intentPaths;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const net = bundle.network;
    const features = (ip ?? []).map((s) => ({ type: 'Feature', properties: { w: s.w, vph: s.vph }, geometry: { type: 'LineString', coordinates: net.links[s.link].geometry.map(([x, y]) => proj.toLonLat(x, y)) } }));
    (map.getSource('intent-paths') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features } as never);
    try {
      map.setPaintProperty('intent-line', 'line-color', INTENT_COLORS[mode].line);
      map.setPaintProperty('intent-casing', 'line-color', INTENT_COLORS[mode].casing);
    } catch { /* layers exist once the map has loaded */ }
  }, [ip, mode, ready, bundle, proj]); // eslint-disable-line

  // ---- the freeway ramp of the chosen cut-through intent: a labeled point
  const ir = p.intentRamp;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !ir) return;
    const el = document.createElement('div');
    el.className = 'intent-ramp-pin';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="intent-ramp-dot"></span><span class="intent-ramp-text"></span>';
    (el.querySelector('.intent-ramp-text') as HTMLElement).textContent = ir.label;
    const marker = new maplibregl.Marker({ element: el }).setLngLat(proj.toLonLat(ir.x, ir.y)).addTo(map);
    return () => { marker.remove(); };
  }, [ir, ready, proj]);

  // ---- bike network layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    for (const id of ['bike-lane', 'bike-route']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', p.showBikeNet ? 'visible' : 'none');
  }, [p.showBikeNet, ready]);

  // ---- overlay values -> feature-state
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const links = bundle.network.links;
    const ls = p.linkStats;
    const vis = clipped.linkVisible;
    const change = p.view === 'change';
    const S = linkStatsView(ls), B = linkStatsView(p.baseStats);
    if (prevView.current !== p.view) { prevView.current = p.view; prevT.current = new Float32Array(0); }
    if (prevT.current.length !== links.length) prevT.current = new Float32Array(links.length).fill(-3);
    const mk: number[] = [];
    for (let i = 0; i < links.length; i++) {
      if (!vis[i] || !linkMeasured(links[i])) continue;
      const l = links[i];
      const blk = p.index.blocks[p.index.blockOfLink[i]].links;
      const t = quantizeIntensity(change ? (ls && p.baseStats ? linkChangeIntensity(p.overlay, B, S, i, blk) : NO_DATA)
        : ls ? linkIntensity(p.overlay, S, i, p.overlayMax, blk) : -1);
      if (prevT.current[i] !== t) {
        prevT.current[i] = t;
        map.setFeatureState({ source: 'links', id: i }, { t });
      }
      if (change && changeMark(prevT.current[i])) {
        const q = pointAtLinkMeters(l, l.length / 2);
        mk.push(q.x + Math.sin(q.heading) * 2, q.y - Math.cos(q.heading) * 2, prevT.current[i]);
      }
    }
    marks.current = mk;
    schedule();
  }, [p.linkStats, p.baseStats, p.view, p.overlay, p.overlayMax, ready, bundle, clipped, p.index]);

  // ---- view switch: swap paint expressions once, not per update
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const v = p.view;
    map.setPaintProperty('links', 'line-color', ramp(mode, v) as never);
    map.setPaintProperty('links', 'line-width', widthExpr(v) as never);
    map.setPaintProperty('links-casing', 'line-width', casingWidth(v) as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.view, ready]);

  // ---- redraw on frames
  useEffect(() => {
    if (!p.client) return;
    p.client.onFrame = scheduleFrame;
    schedule();
    return () => { if (p.client) p.client.onFrame = null; window.clearTimeout(drawTimer.current); drawTimer.current = 0; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.client]);
  useEffect(() => { schedule(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mode, p.visible, p.modes, p.still]);
  useEffect(() => { if (p.visible) mapRef.current?.resize(); }, [p.visible]);

  // ---- intervention markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markers.current.forEach((m) => m.remove());
    const net = bundle.network;
    const out: maplibregl.Marker[] = [];
    const filters: { iv: Extract<Intervention, { type: 'modal_filter' }>; legs: ReturnType<typeof filterLegs> | null }[] = [];
    for (const iv of p.interventions.filter((v) => interventionInRegion(v, net, region))) {
      const [x, y] = interventionPoint(iv, net);
      let at = proj.toLonLat(x, y), offset: [number, number] = [0, 0];
      const el = document.createElement(iv.type === 'modal_filter' ? 'button' : 'div');
      let title = describeInterventionFull(iv, net, p.index);
      if (iv.type === 'modal_filter') {
        // The bars are the drawing; this invisible control keeps the filter reachable by keyboard, pointer and touch (24 CSS px, WCAG 2.2 SC 2.5.8).
        el.className = 'iv-hit';
        (el as HTMLButtonElement).type = 'button';
        el.setAttribute('aria-label', title);
        el.onclick = () => {
          const L = live.current;
          if (!L.interactive) return;
          if ('link' in iv) L.onHit({ kind: 'block', block: L.index.blockOfLink[iv.link], point: [x, y], nearLink: iv.link, via: 'map' });
          else L.onHit({ kind: 'node', node: iv.node, via: 'map' });
        };
        filters.push({ iv, legs: 'node' in iv ? filterLegs(net, p.index, iv.node) : null });
      } else if (iv.type === 'diagonal_diverter') {
        // A thick barrier line along the diagonal, outlined in the opposite tone so it reads on light and dark basemaps.
        el.className = 'iv-diverter';
        el.innerHTML = `<svg width="44" height="44" viewBox="-22 -22 44 44" focusable="false"><g transform="rotate(${iv.bearing})"><line x1="0" y1="-17" x2="0" y2="17" class="iv-dd-halo"/><line x1="0" y1="-17" x2="0" y2="17" class="iv-dd-out"/><line x1="0" y1="-17" x2="0" y2="17" class="iv-dd-in"/></g></svg>`;
        el.setAttribute('aria-hidden', 'true');
      } else {
        const sign = speedSign(net, iv);
        if (sign) {
          el.className = 'iv-sign';
          el.innerHTML = speedSignElement(sign.mph, SIGN_PX);
          title = sign.name;
          const o = signOffset(sign.heading, SIGN_PX);
          offset = [o.dx, o.dy];
          at = proj.toLonLat(sign.x, sign.y);
        } else {
          const picto = pictoOf(symbolOf(iv, net));
          if (picto) {
            el.className = 'iv-sign';
            el.innerHTML = pictoElement(picto, PICTO_PX, { rotate: pictoRotation(iv, net) });
          }
        }
        el.setAttribute('aria-hidden', 'true');
      }
      el.title = title;
      out.push(new maplibregl.Marker({ element: el, offset }).setLngLat(at).addTo(map));
    }
    markers.current = out;
    setHitsInteractive(out, live.current.interactive);
    // Each bar keeps its fixed place on its street, 8 m from where the leg begins, at every zoom; zoomed out the bars of a junction overlap into one compact mark.
    const feats: unknown[] = [];
    for (const { iv, legs } of filters) {
      const bars: Bar[] = 'link' in iv ? [blockBar(net.links[iv.link])] : legBars(legs!, iv.legs);
      const props = 'link' in iv ? { link: iv.link } : { node: iv.node };
      for (const b of bars) feats.push({ type: 'Feature', properties: { rot: b.bearing, ...props }, geometry: { type: 'Point', coordinates: proj.toLonLat(b.center[0], b.center[1]) } });
    }
    (map.getSource('blocked') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: feats } as never);
  }, [p.interventions, ready, bundle, proj, p.index, region]);

  useEffect(() => { setHitsInteractive(markers.current, p.interactive); }, [p.interactive]);

  // ---- selection highlight and keeping it in view
  const selKey = p.selection ? `${p.selection.kind}-${p.selection.kind === 'block' ? p.selection.block : p.selection.node}-${p.selection.via}` : '';
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource('selection') as maplibregl.GeoJSONSource | undefined;
    const net = bundle.network, sel = p.selection;
    const feats: unknown[] = [];
    if (sel?.kind === 'block') {
      for (const id of p.index.blocks[sel.block].links) feats.push(...lineFeature(region, proj, net.links[id].geometry));
    } else if (sel) {
      const n = net.nodes[sel.node];
      feats.push({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: proj.toLonLat(n.x, n.y) } });
    }
    src?.setData({ type: 'FeatureCollection', features: feats } as never);
    if (sel) {
      if (sel.via === 'map' && window.matchMedia('(max-width: 719.98px)').matches) userMoved.current = true;
      reveal.current(sel.via !== 'map');
    }
  }, [selKey, ready]); // eslint-disable-line

  // ---- transient highlight from the lists
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const net = bundle.network, t = hoverTargets(p.index, p.hover);
    const feats: unknown[] = [];
    for (const id of t.links) feats.push(...lineFeature(region, proj, net.links[id].geometry));
    if (t.node !== null) {
      const n = net.nodes[t.node];
      feats.push({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: proj.toLonLat(n.x, n.y) } });
    }
    (map.getSource('place-hover') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: feats } as never);
  }, [p.hover, ready, bundle, region, proj, p.index]);

  // ---- picking
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const cvs = map.getCanvas();
    const nodeIds = new Set(p.index.intersections);
    const find = (lngLat: maplibregl.LngLat) => {
      const L = live.current;
      const [x, y] = L.proj.toLocal(lngLat.lng, lngLat.lat);
      if (!L.region.contains(x, y)) return { hit: null, x, y };
      const mpp = metersPerPixel(map.getZoom(), lngLat.lat);
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const hit = hitTest(L.bundle.network, x, y, { nodeTolM: (coarse ? 22 : 14) * mpp, linkTolM: (coarse ? 16 : 10) * mpp, nodeIds, grid: L.grid });
      return { hit, x, y };
    };
    const hoverSrc = () => map.getSource('hover') as maplibregl.GeoJSONSource | undefined;
    const clearHover = () => { hoverRef.current = { link: null, node: null, props: null }; hoverSrc()?.setData({ type: 'FeatureCollection', features: [] }); setHoverText(''); setHoverLink(null); cvs.style.cursor = ''; };
    const move = (e: maplibregl.MapMouseEvent) => {
      if ((e.originalEvent as MouseEvent).buttons) return;
      const L = live.current, net = L.bundle.network;
      const { hit } = find(e.lngLat);
      const shown = { link: hit?.kind === 'link' ? hit.link : null, node: hit?.kind === 'node' ? hit.node : null, props: L };
      const last = hoverRef.current;
      if (last.props === L && last.link === shown.link && last.node === shown.node) return;
      hoverRef.current = shown;
      const feats: unknown[] = [];
      let text = '';
      setHoverLink(hit?.kind === 'link' ? hit.link : null);
      if (hit?.kind === 'link') {
        const blk = L.index.blocks[L.index.blockOfLink[hit.link]];
        for (const id of blk.links) feats.push(...lineFeature(L.region, L.proj, net.links[id].geometry));
        text = blk.label;
      } else if (hit) {
        const n = net.nodes[hit.node];
        feats.push({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: L.proj.toLonLat(n.x, n.y) } });
        text = L.index.nodeName[hit.node];
      }
      hoverSrc()?.setData({ type: 'FeatureCollection', features: feats } as never);
      setHoverText(text);
      cvs.style.cursor = hit ? 'pointer' : '';
    };
    // A click that ends a drag or pan is not a selection.
    let down: { x: number; y: number } | null = null;
    const press = (e: { point: { x: number; y: number } }) => { down = { x: e.point.x, y: e.point.y }; };
    const click = (e: maplibregl.MapMouseEvent) => {
      if (!live.current.interactive) return;
      if (down && Math.hypot(e.point.x - down.x, e.point.y - down.y) > 6) return;
      const L = live.current;
      const bar = map.queryRenderedFeatures([[e.point.x - 8, e.point.y - 8], [e.point.x + 8, e.point.y + 8]], { layers: ['blocked-bars'] })[0]?.properties;
      if (bar) {
        if (typeof bar.node === 'number') return L.onHit({ kind: 'node', node: bar.node, via: 'map' });
        const [bx, by] = L.proj.toLocal(e.lngLat.lng, e.lngLat.lat);
        return L.onHit({ kind: 'block', block: L.index.blockOfLink[bar.link], point: [bx, by], nearLink: bar.link, via: 'map' });
      }
      const { hit, x, y } = find(e.lngLat);
      if (!hit) return L.onHit(null);
      if (hit.kind === 'node') return L.onHit({ kind: 'node', node: hit.node, via: 'map' });
      L.onHit({ kind: 'block', block: L.index.blockOfLink[hit.link], point: [x, y], nearLink: hit.link, via: 'map' });
    };
    map.on('mousemove', move); map.on('mousedown', press); map.on('touchstart', press); map.on('click', click); cvs.addEventListener('mouseleave', clearHover);
    return () => {
      map.off('mousemove', move); map.off('mousedown', press); map.off('touchstart', press); map.off('click', click); cvs.removeEventListener('mouseleave', clearHover);
      clearHover();
    };
  }, [ready]); // eslint-disable-line

  // ---- image export and context menu
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const downloadImage = async (fmt: ImageFormat) => {
    const map = mapRef.current;
    if (!map) return;
    const L = live.current;
    try {
      const w = map.getContainer().clientWidth, h = map.getContainer().clientHeight;
      const base = await grabMap(map, w, h, EXPORT_SCALE);
      const net = L.bundle.network;
      const marks: BadgeMark[] = L.interventions.filter((iv) => interventionInRegion(iv, net, L.region)).flatMap((iv): BadgeMark[] => {
        const [x, y] = interventionPoint(iv, net);
        const q = map.project(L.proj.toLonLat(x, y));
        if (iv.type === 'modal_filter') {
          const z = map.getZoom(), sz = barPx(z);
          return ('link' in iv ? [blockBar(net.links[iv.link])] : legBars(filterLegs(net, L.index, iv.node), iv.legs)).map((b) => {
            const c = map.project(L.proj.toLonLat(b.center[0], b.center[1]));
            return { x: c.x, y: c.y, len: sz.length, thick: sz.thick, type: 'leg' as const, bearing: b.bearing };
          });
        }
        const sign = speedSign(net, iv);
        if (sign) {
          const s = map.project(L.proj.toLonLat(sign.x, sign.y)), o = signOffset(sign.heading, SIGN_PX);
          return [{ x: s.x + o.dx, y: s.y + o.dy, type: 'speed_sign' as const, mph: sign.mph }];
        }
        if (iv.type === 'diagonal_diverter') return [{ x: q.x, y: q.y, type: 'diagonal_diverter' as const, bearing: iv.bearing }];
        const picto = pictoOf(symbolOf(iv, net));
        return picto ? [{ x: q.x, y: q.y, type: 'picto' as const, picto, rotate: pictoRotation(iv, net) }] : [];
      });
      const change = L.view === 'change';
      const legend = legendModel(L.overlay, L.mode, change);
      const css = getComputedStyle(document.documentElement);
      const v = (n: string, d: string) => css.getPropertyValue(n).trim() || d;
      const time = L.still ? STILL_TIME : (L.client?.frame?.time ?? 0);
      const cv = composeImage({
        base, width: w, height: h,
        paintOnMap: (g) => { paintOverlay(g, w, h); drawBadges(g, marks); },
        caption: captionOf({
          area: net.name, period: L.periodLabel, time, shows: change ? 'change' : L.source, overlayName: legend.name,
          interventions: L.interventions.map((iv) => describeInterventionFull(iv, net, L.index)),
        }),
        legend,
        keys: { car: L.modes.car && !L.still, bicycle: L.modes.bicycle && !L.still, pedestrian: L.modes.pedestrian && !L.still, symbols: mapSymbols(L.interventions.filter((iv) => interventionInRegion(iv, net, L.region)).map((iv) => symbolOf(iv, net)), !!L.intentPaths?.length), reasonColor: INTENT_COLORS[L.mode].line, agents: { car: AGENT_COLORS[L.mode].car, bike: AGENT_COLORS[L.mode].bike, ped: AGENT_COLORS[L.mode].ped, ring: AGENT_COLORS[L.mode].ring } },
        theme: { surface: v('--surface', '#ffffff'), text: v('--text', '#1b2430'), muted: v('--muted', '#4a5565'), border: v('--border', '#c9c6bc') },
      });
      const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, FORMATS[fmt].mime, 0.92));
      if (!blob) throw new Error('The browser could not encode the image.');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = exportFileName(net.name, L.periodLabel, time, fmt);
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      L.onAnnounce(`Map image downloaded as ${FORMATS[fmt].label}.`);
    } catch (e) {
      L.onAnnounce(`Could not download the map image: ${(e as Error).message}`);
    }
  };
  useEffect(() => {
    p.exportRef.current = downloadImage;
    return () => { p.exportRef.current = null; };
  });
  // Only the map itself: its controls, pop-ups and the rest of the page keep the browser's own menu.
  const onMapContext = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (!p.visible || !(box.current?.contains(t) || t === canvas.current) || t.closest('.maplibregl-ctrl')) return;
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };
  const onMapKey = (e: React.KeyboardEvent) => {
    if (!(e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) return;
    const t = e.target as HTMLElement;
    if (!box.current?.contains(t) || t.closest('.maplibregl-ctrl')) return;
    e.preventDefault();
    const r = box.current.getBoundingClientRect();
    setMenu({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  const anchor = useMemo(() => {
    if (!p.selection) return null;
    const [x, y] = selectionAnchor(bundle.network, p.index, p.selection);
    return proj.toLonLat(x, y);
  }, [selKey, p.selection && p.selection.kind === 'block' ? p.selection.point : null, bundle, proj, p.index]); // eslint-disable-line

  const lines = useMemo(() => {
    if (hoverLink === null || !linkMeasured(bundle.network.links[hoverLink])) return [];
    const net = bundle.network, blk = p.index.blocks[p.index.blockOfLink[hoverLink]];
    const stats = p.linkStats ? linkStatsView(p.linkStats) : null, base = p.baseStats ? linkStatsView(p.baseStats) : null;
    const two = blk.links.length > 1;
    const input = { overlay: p.overlay, change: p.view === 'change', mode, max: p.overlayMax, stats, base, block: blk.links };
    const rows = blk.links.map((id) => {
      const line = hoverLine({ ...input, link: net.links[id] });
      return { color: line.color, name: line.name.replace(' on this block', ''), value: line.value, direction: two ? `this direction, ${towardLabel(net, p.index, id)}` : null };
    });
    if (two && p.overlay === 'cutthrough') {
      const line = hoverLine({ ...input, link: net.links[blk.links[0]], total: true });
      rows.push({ color: line.color, name: rows[0].name, value: line.value.replace(/, both directions$/, ''), direction: 'both directions' });
    }
    return rows;
  }, [hoverLink, p.linkStats, p.baseStats, p.view, p.overlay, p.overlayMax, mode, bundle, p.index]);

  return (
    <div className="map-wrap" hidden={!p.visible} onContextMenu={onMapContext} onKeyDown={onMapKey}>
      <div ref={box} className="map" role="group" aria-label={`Interactive map of ${bundle.network.name}`} />
      <canvas ref={canvas} className="map-overlay" aria-hidden="true" />
      {hoverText && !p.popover && (
        <div className="map-hint" aria-hidden="true">
          <div>{hoverText}</div>
          {lines.length === 0 && hoverLink !== null && (
            <div className="map-hint-metric"><div className="map-hint-name">Outside the study area: not measured</div></div>
          )}
          {lines.length > 0 && (
            <div className="map-hint-metric">
              <div className="map-hint-name">{lines[0].name}{p.early && <span className="early-tag"> {EARLY_LABEL}</span>}</div>
              <div className="map-hint-rows">
                {lines.map((line, i) => (
                  <div key={i} className="map-hint-row">
                    <span className="swatch" style={line.color ? { background: line.color } : { visibility: 'hidden' }} />
                    <span className="map-hint-val">{line.value}</span>
                    {line.direction && <span className="map-hint-dir">{line.direction}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {menu && (
        <MapMenu at={menu} label="Map actions" onClose={() => setMenu(null)}
          items={(['png', 'jpeg'] as ImageFormat[]).map((f) => ({ id: f, label: `Download map as ${FORMATS[f].label}`, onSelect: () => { void downloadImage(f); } }))} />
      )}
      {p.popover && anchor && ready && mapRef.current && <PopoverFrame map={mapRef.current} anchor={anchor}>{p.popover}</PopoverFrame>}
    </div>
  );
}

