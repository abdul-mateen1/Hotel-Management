// bklit-ui chart-child-passthrough.ts `CHART_CLIP_PASSTHROUGH`: the flag a wrapper component sets so the chart classifies its single child as
// that child (a Grid wrapped in a visibility toggle stays outside the reveal clip). Every framework's chart here reads a carrier wrapped in a
// user component through registration, at the wrapper's position and only while the wrapper renders it, which is what the flag asks for, so
// the flag is accepted and needs no reading; React's `extractBandConfigs` / `extractProjectionLineConfigs` walk into flagged wrappers as bklit's do.

/** Marker on wrapper components whose single child keeps its own classification: `MyToggle[CHART_CLIP_PASSTHROUGH] = true`. */
export const CHART_CLIP_PASSTHROUGH = "__chartClipPassthrough";
