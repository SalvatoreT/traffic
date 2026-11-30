import { changeAt, type Proposal } from '../../src/lib/proposals';

/** The label of the i-th decoded intervention of a package: a ban set's bans share the set's label, so the index maps through `changeAt`, not the changes array. */
export function itemLabel(changes: Proposal['interventions'], i: number, type: string): string {
  return changeAt(changes, i)?.label ?? type;
}
