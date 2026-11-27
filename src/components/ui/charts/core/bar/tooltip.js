import { seriesLabels } from "../tooltip/series-labels";

/** A bar point as the shared options read it: category on x, value on y, and its data row as the datum, so `rows` / `content` get the row (not the internal BarDatum). */
const rowPoint = (p, horizontal) => {
  // SAFETY: every point of the bar chart's marks (bars, squares, depth) carries a BarDatum, built by buildBarData.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
  const { source } = p.datum;
  return horizontal ? { ...p, xValue: p.yValue, yValue: p.xValue, datum: source } : { ...p, datum: source };
};

/** The hovered points as tooltip rows read them (horizontal bars carry the value on x and the category on y). */
export const barTooltipPoints = (points, horizontal) => points.map((p) => rowPoint(p, horizontal));

export const barTooltipSeries = series => ({
  order: series.map((s) => s.key),
  colors: Object.fromEntries(series.map((s) => [s.key, s.fill])),
  labels: seriesLabels(series.flatMap((s) => s.bar ?? s.squares ?? []))
});
