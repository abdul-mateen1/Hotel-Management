// The bar chart's public context (`useChart()` for its custom children): the bridged chart context (core/cartesian/context.ts
// `createBridgedContext`) over the bar's band and value scales, with bklit's bar fields (barScale, bandWidth, stackOffsets, hoveredBarIndex,
// setHoveredBarIndex, ...). It is measured from the host's content box; nothing else is read from the DOM. Each field keeps its identity while
// its inputs do (user effects key on them). The controller (controller.ts `contextAt`) feeds it each read.
import { scaleBand } from "d3-scale";
import { createBridgedContext, focusRowOf, referenceAreasKey, referenceAreasOfKey, valueScale } from "../cartesian/context";
import { shortDateFmt } from "../format";
import { memoCell } from "../memo";
import { scaleLinear, scaleUtc } from "../scales";
import { numberOrZero } from "./model";

/** The plot's size inside a host box of `size`. */
export const barInnerSize = (size, margin) => ({
  innerWidth: Math.max(0, size.width - margin.left - margin.right),
  innerHeight: Math.max(0, size.height - margin.top - margin.bottom)
});

/** One builder per chart, fed on each read. */
export function createBarContext() {
  const categoryOfCell = memoCell();
  const categoriesCell = memoCell();
  const barScaleCell = memoCell();
  const valueAxisCell = memoCell();
  const rowIndexCell = memoCell();
  const xScaleCell = memoCell();
  const xAccessorCell = memoCell();
  const dateLabelsCell = memoCell();
  const linesCell = memoCell();
  const yScalesCell = memoCell();
  const stackOffsetsCell = memoCell();
  const extrasCell = memoCell();
  const referenceAreasCell = memoCell();
  const pixelOfCell = memoCell();
  const focusRowCell = memoCell();
  const xAtCell = memoCell();
  const hoverExtrasCell = memoCell();
  const bridged = createBridgedContext();
  return (input) => {
    const { data, xDataKey, orientation, stacked, barGap, series, valueDomain, margin, size, animationDuration, table, containerRef, interaction, isLoaded, focused } = input;
    const horizontal = orientation === "horizontal";
    const { innerWidth, innerHeight } = barInnerSize(size, margin);
    const categoryOf = categoryOfCell([xDataKey], () => d => String(d[xDataKey]));
    const categories = categoriesCell([data, categoryOf], () => data.map(categoryOf));
    const bandLength = horizontal ? innerHeight : innerWidth;
    const barScale = barScaleCell([categories, bandLength, barGap], () => scaleBand().domain(categories).range([0, bandLength]).padding(barGap));
    const valueAxis = valueAxisCell([valueDomain, horizontal, innerWidth, innerHeight], () => {
      const [lo, hi] = valueDomain;
      return horizontal ? scaleLinear().domain([lo, hi]).range([0, innerWidth]) : valueScale([lo, hi], innerHeight);
    });
    const rowIndex = rowIndexCell([data], () => new Map(data.map((row, i) => [row, i])));
    // bklit exposes a Date-typed x scale for bar charts: row i maps to the centre of band i.
    const xScale = xScaleCell([barScale, categories, data.length, horizontal, innerWidth], () => {
      const centre = i => (barScale(categories[i] ?? "") ?? 0) + barScale.bandwidth() / 2;
      return scaleUtc()
        .domain([new Date(0), new Date(Math.max(1, data.length - 1))])
        .range(horizontal || data.length === 0 ? [0, innerWidth] : [centre(0), centre(Math.max(1, data.length - 1))]);
    });
    const xAccessor = xAccessorCell([rowIndex], () => d => new Date(rowIndex.get(d) ?? 0));
    const dateLabels = dateLabelsCell([data, xDataKey], () => data.map((row) => (row[xDataKey] instanceof Date ? shortDateFmt.format(row[xDataKey]) : String(row[xDataKey]))));
    const lines = linesCell([series], () => series.map((sr) => ({ dataKey: sr.key, stroke: sr.fill, strokeWidth: 2 })));
    const yScales = yScalesCell([valueAxis], () => ({ left: valueAxis }));
    const stackOffsets = stackOffsetsCell([data, lines, stacked], () => {
      if (!stacked) {
        return undefined;
      }
      const offsets = new Map();
      for (const [i, row] of data.entries()) {
        const point = new Map();
        let cumulative = 0;
        for (const line of lines) {
          point.set(line.dataKey, cumulative);
          cumulative += numberOrZero(row[line.dataKey]);
        }
        offsets.set(i, point);
      }
      return offsets;
    });
    const extras = extrasCell([barScale, categoryOf, orientation, stacked, stackOffsets, data.length, bandLength], () => ({
      barScale,
      barXAccessor: categoryOf,
      orientation,
      stacked,
      stackOffsets,
      bandWidth: barScale.bandwidth(),
      columnWidth: data.length > 0 ? bandLength / data.length : 0,
    }));
    const bandsKey = referenceAreasKey(table);
    const referenceAreas = referenceAreasCell([bandsKey], () => referenceAreasOfKey(bandsKey));
    // Rows are focused at their band centre on the plot's middle line; the category strategy snaps like a pointer move.
    const pixelOf = pixelOfCell([barScale, categories, horizontal, margin, innerWidth, innerHeight], () => (index) => {
      if (index < 0 || index >= categories.length) {
        return null;
      }
      const centre = (barScale(categories[index]) ?? 0) + barScale.bandwidth() / 2;
      return horizontal ? { x: margin.left + innerWidth / 2, y: margin.top + centre } : { x: margin.left + centre, y: margin.top + innerHeight / 2 };
    });
    const focusRow = focusRowCell([containerRef, interaction, pixelOf], () => focusRowOf(containerRef, interaction, pixelOf));
    const xAt = xAtCell([barScale, categoryOf], () => f => (barScale(categoryOf(f.row)) ?? 0) + barScale.bandwidth() / 2);
    const hoverExtras = hoverExtrasCell([extras, focused, focusRow], () => ({ ...extras, hoveredBarIndex: focused?.index ?? null, setHoveredBarIndex: focusRow }));
    return bridged({ data, margin, size, containerRef, isLoaded, xScale, yScales, lines, animationDuration, xAccessor, dateLabels, xAt, extras: hoverExtras, focusRow, referenceAreas, focused });
  };
}
