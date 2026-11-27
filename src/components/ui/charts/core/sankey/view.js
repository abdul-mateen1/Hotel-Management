import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** Holds the CSS entrances (node grow, label fades: styles.css) at their first keyframe until two frames after the mount's passive moment. */
export const SANKEY_HOLD_ATTR = "data-bkm-sk-hold";

/** Raised once the CSS entrances have ended: styles.css drops the finished animations (cheaper hover recalcs). */
export const SANKEY_SETTLED_ATTR = "data-bkm-sk-settled";

/** When the last CSS entrance ends, from the hold's release: flows start at 0.2 of the duration, staggered over another 0.32 (styles.css),
 * and run one duration; labels and nodes end earlier. A margin covers a late frame. */
export const sankeySettleMs = entranceMs => Math.ceil(entranceMs * 1.52) + 150;

/** The host's attributes. */
export const sankeyHostAttrs = () => ({
 "data-bkm-chart": "sankey",
 [SANKEY_HOLD_ATTR]: "",
 "data-slot": "chart"
});

/** RendererChart.js:116-119 with no width: as wide as the host (`100%`), the aspect ratio gives the height. */
export const sankeySurfaceStyle = aspectRatio => surfaceHostStyle(surfaceBox({ aspectRatio }));
