// The pie's and ring's host (react/pie-chart.tsx, react/ring-chart.tsx render it): a square box, `size` px or the parent's width, the chart
// centred in it, and the centre overlay (PieCenter, RingCenter) over it. A reader's `style` goes after these.
import { px } from "../style";

/** The host's box: `fixedSize` px square, or the parent's width at 1:1 (no `size`, or 0). */
export const polarBoxStyle = fixedSize => fixedSize !== undefined && fixedSize !== 0 ? { height: px(fixedSize), width: px(fixedSize) } : { "aspect-ratio": "1 / 1", width: "100%" };

/** The mounted host's style: the chart centred, the overlay's containing block, then `vars` (custom properties) and the box. */
export const polarHostStyle = (vars, box) => ({
  "align-items": "center",
  display: "flex",
  "justify-content": "center",
  position: "relative",
  ...vars,
  ...box
});

/** The centre overlay: the whole host, its content centred, never hit. */
export const CENTER_OVERLAY_STYLE = {
  "align-items": "center", display: "flex", inset: 0, "justify-content": "center", "pointer-events": "none", position: "absolute",
};
