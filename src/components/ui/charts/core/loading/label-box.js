// Where a chart's `loadingLabel` sits: over the plot, not the whole surface (bklit's heatmap-chart.tsx centres its label the same way).
// The plot, distribution and mark chart engines put their label in this box, inside a positioned host.
import { px } from "../style";

/** The plot area inside the host: the surface inset by the chart's margins. The label's text centres in it. */
export const loadingLabelBox = margin => ({
  position: "absolute",
  top: px(margin.top),
  right: px(margin.right),
  bottom: px(margin.bottom),
  left: px(margin.left),
  "pointer-events": "none"
});
