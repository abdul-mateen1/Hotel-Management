import { surfaceBox, surfaceHostStyle } from "../surface/surface";
import { bklitSurfaceStyle } from "../theme";

/** The host before the first frame: full width, the reader's style, the height. */
export const BARE_HOST_STYLE = { width: "100%" };
export const BARE_HOST_ATTRS = { "data-bkm-chart": "liveline" };

/** The built host before the reader's style: positioned for its layers, with the surface tokens. */
export const LIVE_HOST_STYLE = /* @__PURE__ */ (() => ({
 width: "100%",
 position: "relative",
 ...bklitSurfaceStyle
}))();

/** bklit's LiveYAxis layer: an absolute inset-0, pointer-events-none layer over the plot (live-y-axis.tsx:188-191). */
export const LABELS_LAYER_STYLE = { position: "absolute", inset: 0, "pointer-events": "none" };

/** A surface's host box at `height` (RendererChart.js:116-119 with a height and no aspect ratio). */
export const liveSurfaceStyle = height => surfaceHostStyle(surfaceBox({ height }));
