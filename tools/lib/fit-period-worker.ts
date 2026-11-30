// One period's demand fit in a worker thread for tools/build-demand.ts: the same `fitPeriod` call, run beside the other periods.
import { parentPort, workerData } from 'node:worker_threads';
import { fitPeriod, type PeriodResult } from './demand-fit';

export type FitPeriodArgs = Parameters<typeof fitPeriod>;

const args = workerData as FitPeriodArgs;
const r: PeriodResult = fitPeriod(...args);
if (r.rampRoutes) {
  const { routes, entries } = r.rampRoutes;
  r.rampRoutes = { routes, entries };
}
parentPort!.postMessage(r);
