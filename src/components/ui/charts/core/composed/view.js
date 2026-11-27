import { rowColorOf } from "../cartesian/view";
import { surfaceBox, surfaceHostStyle } from "../surface/surface";
import { bklitSurfaceStyle } from "../theme";
import { seriesLabels } from "../tooltip/series-labels";

/** The host's style: the box at the chart's aspect ratio, the surface tokens and the entrance span the scoped CSS reads. */
export const composedHostStyle = (aspectRatio, duration) => ({
  width: "100%",
  position: "relative",
  "aspect-ratio": aspectRatio,
  ...bklitSurfaceStyle,
  "--bkm-enter-ms": `${duration}ms`
});

/** The surface's host box at the parsed aspect ratio, each value as React wrote RendererChart's box (`surfaceBox`). */
export const composedSurfaceStyle = aspectRatio => surfaceHostStyle(surfaceBox({ aspectRatio }));

/** Each tooltip row's dot colour by dataKey: a line's or area's stroke, a bar's `stroke` or `fill`, a point's fill, the candle's close in its direction's
 * colour; a dataKey drawn twice takes its bar's. */
const composedTooltipColors = (series, bars, candle, scatters) => {
  // A ProfitLossLine's row takes the hovered value's sign colour, as on the line chart.
  const colors = Object.fromEntries(series.map((s) => [s.dataKey, rowColorOf(s)]));
  for (const s of scatters) {
    colors[s.dataKey] = s.fill;
  }
  if (candle) {
    colors.close = candle.positiveFill;
  }
  for (const bar of bars) {
    colors[bar.dataKey] = bar.dotColor;
  }
  return colors;
};

/** The default body's rows: tree order, the row colours above, and the labels of the lines and areas first, then the bars and points (a dataKey drawn twice
 * takes the label its first series sets). */
export const composedTooltipBase = (series, bars, order, candle = null, scatters = []) => ({
  order,
  colors: composedTooltipColors(series, bars, candle, scatters),

  // bklit names the candle's row by its dataKey, `close`; it reads as a series name here.
  labels: { ...(candle ? { close: "Close" } : null), ...seriesLabels([...series, ...bars, ...scatters]) }
});
