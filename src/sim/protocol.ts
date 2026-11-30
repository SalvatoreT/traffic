import type { Intervention, Metrics } from '../types';

export interface SimStats {
  metrics: Metrics | null;
  linkStats: Float32Array | null;
  /** Stride 3: intent slot, link id, cumulative through vehicles that left the link. Null when the build or the demand has no intents. */
  intentLinks?: Float32Array | null;
}

export type ToWorker =
  | {
      t: 'init'; network: string; demand: string; mock: boolean; period: string; demandScale: number;
      seed: number; interventions: Intervention[]; speed: number; running: boolean;
    }
  | { t: 'run'; running: boolean }
  /** Sim seconds per wall second; `Infinity` runs both simulations to the end of the period without drawing frames. */
  | { t: 'speed'; speed: number }
  | { t: 'config'; period: string; demandScale: number }
  | { t: 'interventions'; list: Intervention[] }
  | { t: 'reset' };

export type FromWorker =
  /** Hash of the simulator's sources (null for the mock or an older build), sent as soon as the engine loads, before the first build. */
  | { t: 'version'; fingerprint: string | null }
  | { t: 'ready'; engine: 'wasm' | 'mock'; reason?: string }
  /** The worker is building the initial state of both runs (placing today's traffic and letting it settle), or has finished. */
  | { t: 'busy'; busy: boolean }
  | {
      t: 'frame'; time: number; vehicles: Float32Array; signals: Uint8Array;
      /** Wall-clock ms (`performance.timeOrigin + performance.now()`) at which `time` was produced. */
      wall: number;
      /** Sim seconds per wall second at that moment; 0 while paused. */
      rate: number;
      /** Restart count of the worker when the frame was made; the client drops frames from before its latest restart. */
      epoch: number;
    }
  /** `achievedSpeed`: sim seconds advanced per wall second over the last window while running (null when paused or just changed). */
  | { t: 'stats'; time: number; comparing: boolean; scenario: SimStats; baseline: SimStats; achievedSpeed: number | null; epoch: number }
  /** Simulated time reached during a Max run, which draws no frames. */
  | { t: 'progress'; time: number; epoch: number }
  | { t: 'error'; message: string };

/** Shape shared by the WASM `Simulation` class and the TS mock. */
export interface SimLike {
  setInterventions(json: string): void;
  step(seconds: number): void;
  time(): number;
  vehicles(): Float32Array;
  signals(): Uint8Array;
  linkStats(): Float32Array;
  intentLinks?(): Float32Array;
  /** Stride 4: reason slot, origin node, destination node, cars (see the simulator's `intent_trips`). */
  intentTrips?(): Float32Array;
  metrics(): string;
  reset(): void;
  free?(): void;
}
export interface SimCtor { new (network: string, demand: string, config: string): SimLike }
export const VEHICLE_STRIDE = 6;
