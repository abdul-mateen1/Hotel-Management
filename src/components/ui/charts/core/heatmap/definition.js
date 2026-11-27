import { markRendererOption } from "../canvas/renderer";
import { erase } from "../erased-types";
import { defineChart } from "@tanstack/charts/scene";
import { decorative } from "@tanstack/charts/mark/decorative";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { cell, rect } from "@tanstack/charts/rect";
import { link } from "@tanstack/charts/link";
import { text } from "@tanstack/charts/text";
import { tooltip } from "@tanstack/charts/tooltip";
import { createHeatmapFocus } from "./focus";
import {
  heatmapLevelCellFillOpacity,
  heatmapLevelPatternId,
  isHeatmapLevelPattern,
} from "./colors";
import { heatmapCellSeed, seededRandom } from "./motion";
import { bklitTooltipPlacement } from "../tooltip/bklit-tooltip-portal";
import { TOOLTIP_OFFSET } from "../theme";
import { getHeatmapColumnMonthAnchor, isHeatmapGhostBin } from "./columns";
import { getHeatmapContributionLevel } from "./contribution-level";
import { formatHeatmapYAxisLabel, shouldShowHeatmapYAxisTick } from "./day-labels";
import { formatHeatmapMonthShort } from "./format";
import { resolveHeatmapRowOpacity } from "./hover-style";
import { resolveHeatmapSeparatorStrokeDasharray } from "./separators";

/** Rendered height of the default heatmap tooltip body (date, weekday, rule, count). */
const LOADING_BASE_OPACITY = 0.2;
const SHIMMER_SEED_SALT = 73_133;
const FALLBACK_LEVEL = 0;
const LEVELS = [0, 1, 2, 3, 4];
/** The weekday labels' font size (px), and the shortest row that fits one. */
const Y_LABEL_SIZE = 12;
const QUARTER_LABEL_RISE_PX = 8;
/** The baseline of a 12px label in bklit's `text-xs` line box (16px), below the box's top. */
const QUARTER_LABEL_BASELINE_PX = 12;

/** Left edge of a column in plot pixels, including separator gutters. */
export const columnStartX = (column, cellSize, layout) => {
  let gutters = 0;
  if (layout && layout.spacing > 0) {
    for (const at of layout.atColumns) {
      if (at <= column) {gutters += 1;}
    }
  }
  return column * cellSize + gutters * (layout?.spacing ?? 0);
};

/** Ghost bins (outside the display range) are not data: they never draw and never take focus. */
const buildCellData = (
  {
    columns,
    dayLabels,
    displayRange,
    cellSize,
    layout
  }
) => {
  const data = [];
  for (const [column, col] of columns.entries()) {
    const x0 = columnStartX(column, cellSize, layout);
    for (const [row, bin] of col.bins.entries()) {
      if (displayRange === undefined || !isHeatmapGhostBin(bin, displayRange)) {
        data.push({
          colKey: String(column),
          column,
          count: bin.count,
          date: bin.date,
          level: getHeatmapContributionLevel(bin.count),
          row,
          rowKey: dayLabels[row] ?? String(row),
          x0,
          x1: x0 + cellSize,
        });
      }
    }
  }
  return data;
};

const patternRef = (id, prefix) => (prefix === undefined || prefix === "" ? id : `${prefix}-${id}`);

const levelFill = (level, styles, patternIdPrefix) => {
  const style = styles[level] ?? styles[FALLBACK_LEVEL];
  if (isHeatmapLevelPattern(style)) {
    const id = heatmapLevelPatternId(level);
    return `url(#${patternRef(id, patternIdPrefix)})`;
  }
  return style.color;
};

const monthKey = anchor => `${anchor.getFullYear()}-${anchor.getMonth()}`;

/** One tick per month transition, anchored at the first column of the month. */
const monthTicks = columns => {
  const values = [];
  const labels = new Map();
  let lastKey = "";
  for (const [index, column] of columns.entries()) {
    const anchor = getHeatmapColumnMonthAnchor(column);
    if (anchor !== null && monthKey(anchor) !== lastKey) {
      lastKey = monthKey(anchor);
      values.push(index);
      labels.set(index, formatHeatmapMonthShort(anchor));
    }
  }
  return { labels, values };
};

const createCellMaker = (linearX, baseInset, cornerRadius) => {
  const positions = linearX
    ? { x1: datum => datum.x0, x2: datum => datum.x1, y: datum => datum.rowKey }
    : { x: datum => datum.colKey, y: datum => datum.rowKey };
  return (data, options) => {
    const common = { inset: baseInset, radius: cornerRadius, ...options };
    return linearX ? rect(data, { ...common, ...positions }) : cell(data, { ...common, ...positions });
  };
};

const shimmers = (datum, randomness, shimmer) => {
  const random = seededRandom(heatmapCellSeed(datum.column, datum.row) + SHIMMER_SEED_SALT);
  return shimmer && (randomness >= 1 || (randomness > 0 && random() < randomness));
};

// bklit heatmap-cells.tsx:313-348 gives every cell its own random target/duration/pause. Marks take no per-datum opacity channel, so the cells that
// shimmer share one group (`heatmap-loading-shimmer`) and cell-layer.ts loops each rect's own pulses on it.
const loadingMarks = (
  {
    cellData,
    levelStyles,
    patternIdPrefix,
    loadingCellRandomness,
    loadingShimmer
  },
  makeCells
) => {
  const still = [];
  const pulsing = [];
  for (const datum of cellData) {
    (shimmers(datum, loadingCellRandomness, loadingShimmer) ? pulsing : still).push(datum);
  }
  const marks = [];
  for (const [id, data, fillOpacity] of [
    ["heatmap-loading", still, LOADING_BASE_OPACITY],
    ["heatmap-loading-shimmer", pulsing, 1]
  ]) {
    if (data.length > 0) {
      marks.push(makeCells(data, {
        fill: levelFill(0, levelStyles, patternIdPrefix),
        fillOpacity,
        id,
        key: (datum) => `load-${datum.column}-${datum.row}`,
        // bklit heatmap-cells.tsx:149-151: the shimmer layer drops to 0 at once on reveal, the data layer fades in.
        motion: false,
      }));
    }
  }
  return marks;
};

// Marks take a scalar fillOpacity, so cells group by effective opacity; the level -> paint mapping is the chart-level `color` scale.
// Groups are per level (stable ids) so legend dimming only changes fillOpacity, never re-enters cells.
const groupCells = (cellData, levelStyles, rowOpacity) => {
  const groups = new Map();
  for (const datum of cellData) {
    const opacity = resolveHeatmapRowOpacity(datum.row, rowOpacity) * heatmapLevelCellFillOpacity(levelStyles[datum.level] ?? levelStyles[FALLBACK_LEVEL]);
    const id = `heatmap-cells-l${datum.level}-o${opacity}`;
    const entry = groups.get(id);
    if (entry === undefined) {
      groups.set(id, { data: [datum], opacity });
    } else {
      entry.data.push(datum);
    }
  }
  return groups;
};

// The cells draw at once (`motion: false`): their entrance, the shimmer and the conceal are Web Animations the chart starts on the drawn
// cells (cell-layer.ts), not the renderer's per-frame tween.
const readyMarks = (
  {
    cellData,
    levelStyles,
    rowOpacity,
    revealKey,
    cellRenderer
  },
  makeCells
) => {
  const marks = [];
  for (const [groupId, { opacity, data }] of groupCells(cellData, levelStyles, rowOpacity)) {
    marks.push(makeCells(data, {
      ...markRendererOption(cellRenderer),
      color: datum => datum.level,
      fillOpacity: opacity,
      id: groupId,
      key: datum => `${datum.column}-${datum.row}:${revealKey}`,
      motion: false,
    }));
  }
  return marks;
};

// One vertical segment per gutter, spanning bklit's [startOffset+paddingY, innerHeight-paddingY] on a
// pixel-linear helper y scale (`link` is the native segment mark; `ruleX` can only span the full plot).
const separatorRules = (
  {
    cellSize,
    separatorGradientId,
    separatorSpan
  },
  layout,
  separator
) => {
  const xs = layout.atColumns.map((at) => columnStartX(at, cellSize, layout) - layout.spacing / 2);
  return decorative(link(xs, {
    id: "heatmap-separators",
    stroke: separator.gradient === undefined ? separator.stroke ?? "var(--bkm-border)" : `url(#${separatorGradientId})`,
    strokeDasharray: resolveHeatmapSeparatorStrokeDasharray(separator.strokeStyle ?? "solid", separator.strokeDasharray),
    strokeOpacity: separator.gradient === undefined ? separator.strokeOpacity ?? 1 : undefined,
    strokeWidth: separator.strokeWidth ?? 1,
    x1: (value) => value,
    x2: (value) => value,
    y1: () => separatorSpan.y1,
    y2: () => separatorSpan.y2,
    yScale: "sepY",
  }));
};

const separatorLabels = (
  {
    cellSize,
    dayLabels,
    gap,
    margin
  },
  layout,
  separator,
  linearX
) => {
  const labelFormat = separator.labelFormat ?? (quarter => `Q${quarter}`);
  const first = dayLabels[0];
  const labelRows = layout.groups.map((group) => ({
    text: labelFormat(group.quarter, group.startDate),
    x: linearX ? columnStartX(group.startColumnIndex, cellSize, layout) : String(group.startColumnIndex),
  }));
  const labelOffset = separator.labelOffset ?? 0;
  // With a `startOffset`, bklit's label box (a `text-xs` span) tops at `startOffset + labelOffset` from the container top, where the line
  // starts: its baseline sits a line box's ascent lower, placed on the plot-pixel `sepY` scale (whose 0 is the plot top, gap/2 below bklit's).
  // Without one, the labels sit just above the grid (bklit's box would top at the plot top, over the first row).
  const { startOffset } = separator;
  const placement = startOffset === undefined
    ? { dy: -(cellSize / 2) - QUARTER_LABEL_RISE_PX + labelOffset, y: () => first }
    : { dy: 0, y: () => startOffset + labelOffset + QUARTER_LABEL_BASELINE_PX - margin.top - gap / 2, yScale: "sepY" };
  const options = erase({
    anchor: "start",
    // `currentColor` on the label's `color` (styles.css: `--chart-label`), so a `labelClassName` color class restyles it.
    fill: "currentColor",
    fontSize: 12,
    id: "heatmap-separator-labels",
    text: (row) => row.text,
    x: (row) => row.x,
    ...placement,
  });
  return decorative(text(labelRows, options));
};

const separatorMarks = (params, linearX) => {
  const { layout, separator, dayLabels } = params;
  const marks = [];
  if (layout === null) {
    return marks;
  }
  if (linearX && layout.atColumns.length > 0 && separator !== null) {
    marks.push(separatorRules(params, layout, separator));
  }
  if (separator?.showLabels === true && layout.groups.length > 0 && dayLabels.length > 0) {
    marks.push(separatorLabels(params, layout, separator, linearX));
  }
  return marks;
};

const buildHeatmapDefinition = params => {
  const {
    status, columns, dayLabels, cellSize, gap, margin, slack, innerWidth, layout, levelStyles, patternIdPrefix, cornerRadius,
    rowOpacity, yAxis, tooltipEnabled, tooltipInstant, tooltipHideDelay, tooltipClassName, showXAxis, showYAxis, getScene,
  } = params;
  // Separator gutters make the column grid non-uniform, which a band scale cannot express:
  // that case alone uses a linear pixel x scale with `rect` (x1/x2); otherwise a band scale with `cell`.
  const linearX = layout !== null && layout.spacing > 0;
  // Native cells inset by gap/2 on every side, so the plot shifts by it and the svg is gap/2 taller than bklit's (UPSTREAM-GAPS #65).
  const baseInset = gap / 2;
  const loading = status === "loading";

  const xScale = linearX ? scaleLinear().domain([0, innerWidth]) : scaleBand().domain(columns.map((_c, index) => String(index))).padding(0);
  const yScale = scaleBand().domain([...dayLabels]).padding(0);

  const makeCells = createCellMaker(linearX, baseInset, cornerRadius);

  // bklit anchors on the centre of the cell's full bin; the box top/flip rules live in the position-only tooltip portal.
  const tooltipAnchor = points => {
    const point = points.at(0);
    return point === undefined ? null : { x: point.x + baseInset, y: point.y + baseInset };
  };

  const marks = loading ? loadingMarks(params, makeCells) : readyMarks(params, makeCells);
  const decorativeMarks = loading ? [] : separatorMarks(params, linearX);

  const { values: monthValues, labels: monthLabels } = monthTicks(columns);
  const xTickValues = linearX ? monthValues.map((index) => columnStartX(index, cellSize, layout)) : monthValues.map(String);
  const xLabelByTick = new Map();
  for (const [position, index] of monthValues.entries()) {
    xLabelByTick.set(xTickValues[position], monthLabels.get(index) ?? "");
  }
  // Every weekday's label needs a row as tall as its text: when a narrow chart shrinks the rows under that, "all" labels every other row.
  const tickFilter = yAxis.tickFilter === "all" && cellSize < Y_LABEL_SIZE ? "odd" : yAxis.tickFilter;
  const yTickValues = dayLabels.filter((_label, row) => shouldShowHeatmapYAxisTick(row, tickFilter));
  const yOpacity = yAxis.rowOpacity ?? rowOpacity;

  const xHidden = !showXAxis;
  const yHidden = !showYAxis;
  const axisOff = { axis: false, guide: false };
  const spec = {
    color: { domain: [...LEVELS], range: LEVELS.map((level) => levelFill(level, levelStyles, patternIdPrefix)) },
    focus: createHeatmapFocus(getScene),
    focusRing: false,
    // bklit's cells start at the plot's left edge and sit `gap` below its top; the native cell is inset by gap/2 on every side, so the plot moves gap/2 left and down
    // (right and height grow back, stride unchanged) and the axis tick padding absorbs the shift.
    margin: { bottom: margin.bottom + slack.bottom, left: margin.left - baseInset, right: margin.right + baseInset + slack.right, top: margin.top + baseInset },
    marks: erase([...marks, ...decorativeMarks]),
    // No renderer motion: a mark group that leaves (loading <-> ready) goes at once; the cells' motion is cell-layer.ts's.
    motion: false,
    scales: {
      sepY: { axis: false, channel: "y", guide: false, scale: scaleLinear().domain([dayLabels.length * cellSize, 0]) },
      x: xHidden
        ? { ...axisOff, scale: xScale }
        : {
            axis: {
              line: false,
              // bklit heatmap-x-axis.tsx:25-52 draws one label per month, no collision test.
              tickLabels: {
                anchor: "start",
                dx: (
                  {
                    bandwidth
                  }
                ) => (linearX ? 0 : -bandwidth / 2) + baseInset,
                dy: -2.4,
                fontSize: 12,
                opacity: 1,
                thin: false,
              },
              ticks: { format: value => xLabelByTick.get(value) ?? "", padding: 4 + baseInset, size: 0, values: xTickValues },
            },
            guide: false,
            scale: xScale,
            side: "top",
          },
      y: yHidden
        ? { ...axisOff, scale: yScale }
        : {
            axis: {
              line: false,
              // bklit heatmap-y-axis.tsx:44-49 draws every filtered label, no collision test.
              tickLabels: {
                dy: -1.2,
                fontSize: Y_LABEL_SIZE,
                opacity: yOpacity === undefined ? 1 : (
                  {
                    value,
                    index
                  }
                ) => {
                  const row = dayLabels.indexOf(value);
                  return resolveHeatmapRowOpacity(row === -1 ? index : row, yOpacity);
                },
                thin: false,
              },
              ticks: { format: value => formatHeatmapYAxisLabel(value, yAxis.labelFormat), padding: 7, size: 0, values: yTickValues },
            },
            guide: false,
            scale: yScale,
            side: "left",
          },
    },
    svgAnimation: false,
    tooltip: tooltipEnabled && !loading
      ? { className: `bkm-heatmap-tooltip${tooltipInstant ? " bkm-heatmap-tooltip--instant" : ""} ${tooltipClassName}`.trim(), hideDelay: tooltipHideDelay, anchor: tooltipAnchor, offset: TOOLTIP_OFFSET, portal: bklitTooltipPlacement({ animate: false, bottomInset: baseInset }), sticky: false, use: tooltip }
      : false,
  };
  return erase(defineChart(erase(spec)));
};

export { buildCellData, buildHeatmapDefinition };
