import { resourceHost } from "../markup/resources";
import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** The renderer surface's style after its box. */
const HEATMAP_SVG_STYLE = { overflow: "visible" };

/** The surface host's class after TanStack's `ts-chart-host` (styles.css `.ts-bkm-heatmap-svg`). */
export const HEATMAP_SURFACE_CLASS_NAME = "ts-bkm-heatmap-svg";

/** The host's attributes for the chart's id. */
export const heatmapHostAttrs = uid => ({
  "data-bkm-chart": "heatmap",
  "data-hm-id": uid,
  "data-slot": "chart"
});

/** RendererChart.js:104-119 for the chart's `width` and `height`, the heatmap's svg style after the box. */
export const heatmapSurfaceStyle = (width, height) => surfaceHostStyle(surfaceBox({ width, height }), HEATMAP_SVG_STYLE);

/** The defs host of the pass's resources (React's ResourceHost around them), or null without any. */
export const heatmapResourceHost = (uid, resources) => (resources === null ? null : resourceHost(uid, resources));
