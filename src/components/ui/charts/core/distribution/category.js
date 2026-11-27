// The frame of a distribution chart over categories (box plot, violin, beeswarm, ridgeline): the categories in first-seen order, a band
// scale for them and a linear value scale (niced), each with its axis carrier, oriented vertically (categories along the bottom) or
// horizontally (categories down the left), bklit's dashed grid on the value axis only.
import { fittingCategories } from "../axis-fit";
import { propsFor } from "../carriers/table";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { categoryAxis, categoryLabelRoom, gridOn, plotMargin, valueAxis, valueLabelRoom } from "./frame";

/** The categories of `data` under `key`, in first-seen order (rows without one are skipped). */
export const categoriesOf = (data, key) => {
  const seen = new Set();
  for (const row of data) {
    const value = row[key];
    if (value !== null && value !== undefined && value !== "") {
      seen.add(String(value));
    }
  }
  return [...seen];
};

export function categoryFrame(input) {
  const horizontal = input.orientation === "horizontal";
  const xAxis = propsFor(input.table, input.xRole).at(0);
  const yAxis = propsFor(input.table, input.yRole).at(0);
  const grid = propsFor(input.table, "grid").at(0);
  const valueAxisProps = horizontal ? xAxis : yAxis;
  const [lo, hi] = input.domain ?? input.extent;
  const span = hi - lo || Math.abs(hi) || 1;
  const pad = input.domain === undefined ? (input.pad ?? 0.04) * span : 0;
  // Padding never takes an all-positive extent below zero (a load time of -1,000 ms is no tick to show).
  const value = scaleLinear().domain([lo >= 0 ? Math.max(0, lo - pad) : lo - pad, hi + pad]);
  if (input.domain === undefined) {
    value.nice(valueAxisProps?.numTicks ?? 5);
  }
  const valueDomain = value.domain();
  const band = scaleBand()
    .domain(input.categories)
    .paddingInner(input.paddingInner ?? 0.3)
    .paddingOuter(input.paddingOuter ?? 0.2);
  const valueScale = { scale: value, grid: gridOn(grid, horizontal ? "columns" : "rows"), axis: valueAxis(valueAxisProps, horizontal ? "x" : "y") };
  const categoryScale = (side, axis, shown) => ({
    scale: band,
    grid: false,
    axis: categoryAxis(axis !== undefined, side, shown)
  });
  const left = horizontal
    ? (yAxis === undefined ? 16 : categoryLabelRoom(input.categories))
    : (yAxis === undefined ? 16 : valueLabelRoom(valueDomain, yAxis));
  const margin = plotMargin(input.margin, { left, bottom: xAxis === undefined ? 16 : 36 });
  const labelled = width => fittingCategories(input.categories, input.categories, width - margin.left - margin.right);
  return {
    horizontal,
    valueAxisProps,
    valueDomain,
    scalesAt: horizontal
      ? () => ({ x: valueScale, y: categoryScale("y", yAxis) })
      : (width) => ({ x: categoryScale("x", xAxis, labelled(width)), y: valueScale }),
    margin,
  };
}
