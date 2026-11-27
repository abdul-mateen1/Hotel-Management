import { surfaceBox, surfaceHostStyle } from "../surface/surface";
import { seriesLabels } from "../tooltip/series-labels";

/** The surface's host box as RendererChart.js:116-119 writes it: no height, the width and the aspect ratio. */
export const scatterSurfaceStyle = aspectRatio => surfaceHostStyle(surfaceBox({ aspectRatio }));

/** `Scatter` `label` names the default rows; a row's dot is bklit's series colour (`fill || stroke || palette`). */
export const scatterTooltipBase = series => ({
  order: series.map((s) => s.dataKey),
  colors: Object.fromEntries(series.map((s) => [s.dataKey, s.tooltipColor])),
  labels: seriesLabels(series)
});
