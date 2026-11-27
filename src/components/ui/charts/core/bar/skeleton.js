// bklit renders the loading skeleton inside the margin-translated group, in place of the bars (bar-chart.tsx:654-660). No native mark paints a
// masked shimmer, so the skeleton (core/markup/loading.ts `barSkeletonTree`) is bklit's own svg laid over the plot rect.
import { px } from "../style";

// bklit bar-chart.tsx:54-55: skeleton bars when `data` is empty.
const FALLBACK_LOADING_BARS = 12;

/** The skeleton's bar count: one per row, bklit's 12 without data (`barCount = data.length || 12`, bar-chart.tsx:54-55). */
export const barSkeletonCount = rows => (rows > 0 ? rows : FALLBACK_LOADING_BARS);

/** The skeleton svg's style: at the plot's corner, inert to the pointer. */
export const barSkeletonStyle = margin => ({
  position: "absolute",
  left: px(margin.left),
  top: px(margin.top),
  overflow: "visible",
  "pointer-events": "none"
});

/** bklit bar-chart.tsx `effectiveLoadingFill`: `loadingFill`, else the first series' dot colour (its `stroke`, else its fill), so the skeleton
 * shimmers in the colour the bars will take; a chart without a series keeps the skeleton's own foreground. */
export const barSkeletonFill = (loadingFill, series) => {
  const first = series[0];
  return loadingFill ?? first?.bar?.stroke ?? first?.squares?.stroke ?? first?.fill;
};
