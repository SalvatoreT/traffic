## Context

The readout on a proposal card (`.pm-read`) was sized by its content: 78 px for the hint, about 260 px for a street's table and 480 to 610 px for a change's redirect tables on a wide card, capped at 15rem from 44rem up. On two-column cards on screens at least 640 px tall, the card header, the map column and the readout are sticky. Browsers keep a scroll anchor, the first visible element in document order, in place when layout above it changes ([CSS Scroll Anchoring](https://www.w3.org/TR/css-scroll-anchoring-1/)). The spec excludes sticky elements from that choice and picks the anchor within the scroller's optimal viewing region, which `scroll-padding` (21rem on this tab) shrinks from the top. So the anchor was often a disclosure below the readout. When hovering made the readout taller, the browser scrolled the page down by the difference. In headless Chromium, hovering streets on the first live card moved the stage by 159 px each time the readout changed between the hint and a street's table, and back again.

The one-column arrangement has the same exposure: the readout sits between the map and the color ramp, and the ramp comes before it in document order, so it can be the anchor too.

The "Show on map" bar (`.pm-peek`) was a sticky element in the flow at the end of the card's grid. It appeared and disappeared as rows were hovered while the map was out of view, which moved everything after the card by the bar's height and the grid gap.

## Goals / Non-Goals

**Goals:** nothing a selection does changes layout, so the page never scrolls or moves under the pointer.

**Non-Goals:** changing what the readout says, or when the bar appears.

## Decisions

### A fixed readout height, 17rem, in every arrangement

17rem (272 px) holds a street's table on a wide card (measured 261 px) without scrolling. A change's redirect tables scroll inside the box, as they already did past the old 15rem cap. The box is already a focusable region (`tabIndex=0`), so keyboard users can scroll it. Before anything is selected, the hint is centered in the box, so the empty space reads as a placeholder.

Rejected: `overflow-anchor: none` on the stage. It stops the jump, but the buttons and disclosures under the readout would still move under the pointer, and the page would lose anchoring for content that loads above what someone is reading. Rejected: an auto-height readout that overlays the content below it. A pinned selection would then cover the card's buttons.

### "Show on map" in a zero-height sticky slot under the card header

The bar sits in a slot of zero height at the top of the card's map section, sticky at the header's bottom edge (`--prop-head-h`), and hangs below it. It takes no space, and because the header region already covers content scrolling beneath it, every row of the card can still be scrolled clear of the bar. Rejected: the same slot at the end of the card. While a selection is pinned the bar would cover the card's last rows, and they could not be scrolled out from under it. The slot comes first in the section, so keyboard order follows where the bar is seen.

### Top scroll padding 25rem

The stage's `scroll-padding-top` on this tab keeps a focused row below the pinned header and readout. The header (about 6.6rem with its headline lines), the gap (.75rem) and the 17rem readout come to about 24.4rem, so it moves from 21rem to 25rem.

## Risks / Trade-offs

- Before a selection, the readout is about 12rem taller than the hint needs on a wide card, and the card's buttons sit that much lower.
- On a phone a street's readout (about 420 px at 390 px wide) scrolls inside the 17rem box. The box does not contain overscroll there, so a swipe that reaches its end carries on to the page.
