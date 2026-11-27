import { OWN_PILL_NAMES, pillTickStaticCss } from "../cartesian/date-pill";
import { focusEmptyHiddenCss } from "../cartesian/gate-css";
import { surfaceBox, surfaceHostStyle } from "../surface/surface";
import { bklitSurfaceStyle } from "../theme";
import { CANDLE_HOVER_CSS } from "./definition";

/** The close price's colour: its tooltip row's dot and the series the public context names. */
const CLOSE_COLOR = "var(--chart-line-primary)";

/** The default tooltip body's rows (`TooltipBodyOptions` `order` / `colors`): the close alone. */
export const CANDLESTICK_TOOLTIP_BASE = {
  order: ["close"],
  colors: { close: CLOSE_COLOR }
};

/** The series the public context names (`lines`): the close, as a fresh array per chart. */
export const candlestickLines = () => [{ dataKey: "close", stroke: CLOSE_COLOR, strokeWidth: 2 }];

/** Container-owned height: the host follows the wrapper's CSS content height (TanStack renderer.ts observesContainerHeight, responsive-charts.md). */
const FILL_HOST_STYLE = { height: "100%" };

export const candlestickHostAttrs = (uid, built) => ({
  "data-bkm-chart": "candlestick",
  "data-slot": "chart",
  "data-bkm-kit": uid,
  ...built.gridAttrs
});

export const candlestickHostStyle = fadedOpacity => ({
  width: "100%",
  position: "relative",
  "--bkm-faded": fadedOpacity,
  ...bklitSurfaceStyle
});

/** The surface host's box (`surfaceBox`, as RendererChart.js lays it out) with bklit's explicit-height fill after it. */
export const candlestickSurfaceStyle = (aspectRatio, fillHeight) => surfaceHostStyle(surfaceBox({ aspectRatio }), fillHeight ? FILL_HOST_STYLE : undefined);

/** The host's owned <style>: the candles' hover and legend dim, the date pill's tick fade and the empty-focus gate, scoped to this chart. */
export const candlestickCss = (uid, pillTicks) => {
  const scope = `[data-bkm-kit="${uid}"]`;
  const pillCss = pillTicks.active ? (pillTickStaticCss(scope, pillTicks.times, pillTicks.reachPx, OWN_PILL_NAMES) ?? "") : "";
  return `${CANDLE_HOVER_CSS}${pillCss}${focusEmptyHiddenCss(scope)}`;
};
