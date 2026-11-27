/** The most marks a chart fades its dim over: past it the dim snaps (a transition costs ~3 ms a frame at 4x throttle on 500 marks). */
export const SPATIAL_FADE_LIMIT = 320;

/** The props every spatial chart's controller reads beside its family's (core/types/spatial.ts `SpatialChartBaseProps`). */
export const SPATIAL_BASE_KEYS = [
  "aspectRatio",
  "margin",
  "animate",
  "animationDuration",
  "revealSignature",
  "status",
  "loadingLabel",
  "ariaLabel",
  "ariaDescription"
];
