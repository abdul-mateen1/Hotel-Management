import { surfaceBox, surfaceHostStyle } from "../surface/surface";
import { identityMatrix } from "./zoom";

export const DEFAULT_CENTER = [0, 20];
export const DEFAULT_INITIAL_ZOOM = /* @__PURE__ */ identityMatrix();
const DEFAULT_MARGIN = { bottom: 0, left: 0, right: 0, top: 0 };
const DEFAULT_FADED_OPACITY = 0.4;

/** The chart's margin, a side left out at its default. */
export const resolveMargin = margin => ({
  ...DEFAULT_MARGIN,
  ...margin
});

/** The host's style: the box at the chart's aspect ratio, the zoom's grab cursor and touch capture, the fade, the hover dim and the edge fade. */
export const choroplethHostStyle = (
  {
    ratio,
    zoomEnabled,
    edgeFade,
    fadeVars,
    fadedOpacity
  }
) => ({
  "aspect-ratio": String(ratio),
  contain: "layout style paint",
  ...(zoomEnabled ? { cursor: "grab" } : {}),
  overflow: "hidden",
  position: "relative",
  ...(zoomEnabled ? { "touch-action": "none" } : {}),
  width: "100%",
  ...fadeVars,

  // bklit's hover dim of the features group (`fadedOpacity`), read by styles.css.
  "--bkm-choro-dim": fadedOpacity ?? DEFAULT_FADED_OPACITY,

  ...(edgeFade > 0 ? { "--bkm-choro-edge": `${edgeFade}%` } : {})
});

/** The surface's host box at `ratio` (`surfaceBox`), in RendererChart.js:116-119's order. */
export const choroplethSurfaceStyle = ratio => surfaceHostStyle(surfaceBox({ aspectRatio: ratio }));

/** Whether `ChoroplethFeature`'s `patterns` gives defs to render. */
export const hasPatterns = featureConfig => !(featureConfig?.patterns === undefined || featureConfig.patterns === null || featureConfig.patterns === false);

/** The hidden svg the pattern defs render in (`aria-hidden`, out of flow, no box). */
export const PATTERN_DEFS_STYLE = { height: 0, position: "absolute", width: 0 };
