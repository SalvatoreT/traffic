## Why

Moving the pointer over a proposal card's map scrolled the page. The readout beside the map took the height of its content: one line of hint, a street's table (about 260 px on a wide card) or a change's redirect tables (up to about 600 px). When the card's header and map were pinned, the browser's scroll anchor was a disclosure below the readout, so each time the readout grew or shrank the browser scrolled the page by the same amount to keep that disclosure in place. The map moved under the pointer, the pointer landed on another street, and the page kept jumping. The "Show on map" bar had the same fault on a smaller scale: it was added to and removed from the end of the card as rows were hovered, which moved the cards below.

## What Changes

- The readout keeps one fixed height in every card arrangement and scrolls its own content when that is longer. The hint is centered in it before anything is selected.
- The "Show on map" bar lies over the card, just under its pinned header, and takes no space in the layout.
- The stage's top scroll padding on the Proposals tab grows from 21rem to 25rem, so a focused row is not hidden under the taller pinned readout.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `simulator-ui`: selecting on a proposal card does not move the page.

## Impact

`src/components/ProposalMap.tsx`, `src/styles.css`. No data or simulator change.
