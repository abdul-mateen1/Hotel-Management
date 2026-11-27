// Lifecycle vocabulary shared by the native charts' public props.
import { REVEAL_BEZIER } from "./easing";

export const DEFAULT_ANIMATION_DURATION_MS = 1100;
export const DEFAULT_ANIMATION_EASING = `cubic-bezier(${/* @__PURE__ */ REVEAL_BEZIER.join(", ")})`;
export const DEFAULT_CHART_ENTER_TRANSITION = {
  duration: DEFAULT_ANIMATION_DURATION_MS / 1000,
  ease: REVEAL_BEZIER,
  type: "tween",
};

export const DEFAULT_CHART_STATUS = "ready";
/** @internal */
export const DEFAULT_Y_DOMAIN_TWEEN_MS = 500;

/** @internal */
export const resolveRestingChartPhase = status => (status === "loading" ? "loading" : "ready");
/** @internal */
export const isChartInteractionPhase = phase => phase === "ready";

/** @internal */
export const Y_AXIS_DEFAULT_TICK_COUNT = 5;
/** @internal */
export const Y_AXIS_MIN_TICK_COUNT = 1;
/** @internal */
export const Y_AXIS_MAX_TICK_COUNT = 10;

/** @internal */
export const resolveYAxisTickCount = numTicks => {
  if (numTicks === undefined || !Number.isFinite(numTicks)) {
    return Y_AXIS_DEFAULT_TICK_COUNT;
  }
  return Math.min(Y_AXIS_MAX_TICK_COUNT, Math.max(Y_AXIS_MIN_TICK_COUNT, Math.round(numTicks)));
};
