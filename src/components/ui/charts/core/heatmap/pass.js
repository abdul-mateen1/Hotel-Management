// What a HeatmapChart derives from its props and config carriers on each pass (controller.ts; React: each render of react/heatmap/chart.tsx):
// the carriers' config, the column model (filtered, rotated columns, level styles, color and fill scales, separator layout), the metrics, the
// cells, the definition (definition.ts), the tooltip body (tooltip.ts), the pattern and separator-gradient resources as a markup tree, the
// host's style (loading and hover vars) and the context's fields (context.ts). Each value is memoised on the inputs it read in React, so
// its identity holds while they do: a new definition is a redraw.
import { createSvgChartRenderer } from "@tanstack/charts/svg/renderer";
import { propsFor } from "../carriers/table";
import { el } from "../markup/node";
import { patternPresetTree } from "../markup/patterns";
import { memoCell } from "../memo";
import { px } from "../style";
import {
  buildHeatmapColorScaleFromStyles,
  buildHeatmapFillScale,
  heatmapLevelPatternId,
  heatmapLevelPatternRenderOptions,
  isHeatmapLevelPattern,
  resolveHeatmapLevelStyles,
} from "./colors";
import { filterHeatmapColumns, resolveHeatmapDisplayRange, rotateHeatmapColumnBins } from "./columns";
import { DEFAULT_MARGIN, HEATMAP_INACTIVE_OPACITY } from "./context";
import { getHeatmapDayLabels } from "./day-labels";
import { buildCellData, buildHeatmapDefinition } from "./definition";
import { isHeatmapHoverEffectEnabled } from "./hover-style";
import {
  HEATMAP_DEFAULT_ENTER_DURATION_MS,
  HEATMAP_DEFAULT_LOADING_CELL_MAX_OPACITY,
  HEATMAP_DEFAULT_LOADING_CELL_RANDOMNESS,
  HEATMAP_LOADING_CHART_OPACITY,
  resolveHeatmapWaveTiming,
} from "./motion";
import { buildHeatmapSeparatorGradientStops, getHeatmapSeparatorLineY, normalizeHeatmapSeparatorConfig, resolveHeatmapSeparatorLayout } from "./separators";
import { createHeatmapTooltipBody, HEATMAP_TOOLTIP_HIDE_DELAY_MS, heatmapTooltipConfig, heatmapTooltipGlide, heatmapTooltipHold } from "./tooltip";

const MIN_RENDERABLE_DIMENSION_PX = 10;
const DEFAULT_WEEK_ROW_COUNT = 7;
const REVEAL_HASH_MULTIPLIER = 31;
const REVEAL_HASH_MODULUS = 1_000_003;

/** Plot pixels past the grid, under a hundredth of a pixel (float error of a fitted grid) counted as none. */
const plotSlack = pixels => (pixels > 0.01 ? pixels : 0);

/** The width a fluid heatmap assumes until its host is measured. */
export const HEATMAP_INITIAL_WIDTH_PX = 720;
/** The smallest host width change a fluid heatmap follows. */
export const HEATMAP_WIDTH_EPSILON_PX = 0.5;

// One module-level renderer: TanStack's plain SVG renderer, not `motion()`. Nothing in a heatmap animates natively (every mark and the
// definition are `motion: false`, `svgAnimation: false`: the cells' motion is cell-layer.ts's Web Animations), and the tooltip's hold after
// a cell is left is the native `hideDelay` (definition.ts), so the motion engine stays out of the bundle.
export const HEATMAP_RENDERER = /* @__PURE__ */ createSvgChartRenderer();

const hashSignature = signature => {
  let hash = 0;
  for (let index = 0; index < signature.length; index += 1) {
    hash = (hash * REVEAL_HASH_MULTIPLIER + (signature.codePointAt(index) ?? 0)) % REVEAL_HASH_MODULUS;
  }
  return hash;
};

/** The config carriers in the table, normalised to the chart's margin, y axis, separator and tooltip settings. */
const createChartConfig = () => {
  const marginCell = memoCell();
  const yAxisCell = memoCell();
  const separatorConfigCell = memoCell();
  const separatorStyleCell = memoCell();
  const tooltipCell = memoCell();
  return (table, columnSeparators, marginProp) => {
    const cellsProps = propsFor(table, "heatmapCells").at(0);
    const yAxisProps = propsFor(table, "heatmapYAxis").at(0);
    const xAxisProps = propsFor(table, "heatmapXAxis").at(0);
    const tooltipProps = propsFor(table, "heatmapTooltip").at(0);
    const separatorProps = propsFor(table, "heatmapSeparator").at(0);
    const margin = marginCell([marginProp], () => ({
      bottom: marginProp?.bottom ?? DEFAULT_MARGIN.bottom,
      left: marginProp?.left ?? DEFAULT_MARGIN.left,
      right: marginProp?.right ?? DEFAULT_MARGIN.right,
      top: marginProp?.top ?? DEFAULT_MARGIN.top,
    }));
    const yAxis = yAxisCell([yAxisProps], () => ({
      className: yAxisProps?.className,
      labelFormat: yAxisProps?.labelFormat ?? "full",
      rowOpacity: yAxisProps?.rowOpacity,
      tickFilter: yAxisProps?.tickFilter ?? "odd",
    }));
    const separatorConfig = separatorConfigCell(
      [columnSeparators, separatorProps],
      () => columnSeparators ?? normalizeHeatmapSeparatorConfig(separatorProps === undefined ? undefined : { every: separatorProps.every, groupBy: separatorProps.groupBy, spacing: separatorProps.spacing }) ?? undefined,
    );
    const separatorStyle = separatorStyleCell([separatorProps], () => (separatorProps === undefined ? null : {
      className: separatorProps.className, labelClassName: separatorProps.labelClassName, labelFormat: separatorProps.labelFormat, labelOffset: separatorProps.labelOffset,
      showLabels: separatorProps.showLabels, stroke: separatorProps.stroke, strokeDasharray: separatorProps.strokeDasharray,
      strokeOpacity: separatorProps.strokeOpacity, strokeStyle: separatorProps.strokeStyle, strokeWidth: separatorProps.strokeWidth,
      gradient: separatorProps.gradient, paddingY: separatorProps.paddingY, startOffset: separatorProps.startOffset,
    }));
    const tooltipConfig = tooltipCell([tooltipProps], () => heatmapTooltipConfig(tooltipProps));
    return { cellsProps, hasXAxis: table.has("heatmapXAxis"), hasYAxis: yAxisProps !== undefined, margin, separatorConfig, separatorStyle, tooltipConfig, xAxisClassName: xAxisProps?.className, yAxis };
  };
};

const createColumnModel = () => {
  const columnsCell = memoCell();
  const normalizedCell = memoCell();
  const layoutCell = memoCell();
  const levelStylesCell = memoCell();
  const colorScaleCell = memoCell();
  const fillScaleCell = memoCell();
  const hasPatternCell = memoCell();
  return ({ colorScaleProp, data, levelColors, levelStyles, separatorConfig, weekStartDay, xDomain }) => {
    const columns = columnsCell([data, xDomain, weekStartDay], () => rotateHeatmapColumnBins(filterHeatmapColumns(data, xDomain), weekStartDay));
    const normalizedSeparator = normalizedCell([separatorConfig], () => normalizeHeatmapSeparatorConfig(separatorConfig));
    const separatorLayout = layoutCell([normalizedSeparator, columns], () => resolveHeatmapSeparatorLayout(normalizedSeparator, columns));
    const resolvedLevelStyles = levelStylesCell([levelColors, levelStyles], () => resolveHeatmapLevelStyles(levelColors, levelStyles));
    const colorScale = colorScaleCell([colorScaleProp, resolvedLevelStyles], () => colorScaleProp ?? buildHeatmapColorScaleFromStyles(resolvedLevelStyles));
    const fillScale = fillScaleCell([resolvedLevelStyles], () => buildHeatmapFillScale(resolvedLevelStyles));
    const hasPattern = hasPatternCell([resolvedLevelStyles], () => resolvedLevelStyles.some((style) => isHeatmapLevelPattern(style)));
    return { colorScale, columns, fillScale, hasPattern, resolvedLevelStyles, separatorLayout };
  };
};

/** Cell size and chart box (bklit heatmap-chart.tsx computeHeatmapDimensions): square cells sized to the width (`binSize` 0), also to the
 * height under `layout="fill"` (the chart then takes at least the host's height), or `binSize` cells (a fluid chart then takes the grid's width). */
const computeHeatmapMetrics = (
  {
    binSize,
    columns,
    layout,
    liveHeight,
    liveWidth,
    margin,
    separatorLayout,
    sizingColumnCount
  }
) => {
  const rowCount = columns[0]?.bins.length ?? DEFAULT_WEEK_ROW_COUNT;
  const columnCount = columns.length;
  const sizingCount = Math.max(sizingColumnCount ?? columnCount, 1);
  const gutterTotal = separatorLayout ? separatorLayout.atColumns.length * separatorLayout.spacing : 0;
  const explicitBinSize = binSize > 0 ? binSize : undefined;
  const widthCell = Math.max((liveWidth - margin.left - margin.right - gutterTotal) / sizingCount, 0);
  const fill = layout === "fill" && liveHeight > 0;
  const cellSize = explicitBinSize ?? (fill ? Math.min(widthCell, Math.max(liveHeight - margin.top - margin.bottom, 0) / Math.max(rowCount, 1)) : widthCell);
  const innerWidth = columnCount * cellSize + gutterTotal;
  const innerHeight = rowCount * cellSize;
  const chartHeight = fill ? Math.max(liveHeight, margin.top + innerHeight + margin.bottom) : margin.top + innerHeight + margin.bottom;
  const chartWidth = explicitBinSize !== undefined && layout === "fluid" ? margin.left + innerWidth + margin.right : liveWidth;
  const isRenderable = chartWidth >= MIN_RENDERABLE_DIMENSION_PX && chartHeight >= MIN_RENDERABLE_DIMENSION_PX;
  return { cellSize, chartHeight, chartWidth, columnCount, innerHeight, innerWidth, isRenderable, rowCount };
};

/** Each pattern level's tile and the `<pattern>` shifting it onto the plot's origin. */
const patternNodes = (levelStyles, patternIdPrefix, phaseX, phaseY) => levelStyles.flatMap((style, level) => {
  if (!isHeatmapLevelPattern(style) || !style.pattern) {return [];}
  const id = heatmapLevelPatternId(level);
  const scopedId = patternIdPrefix !== undefined && patternIdPrefix !== "" ? `${patternIdPrefix}-${id}` : id;
  const tile = patternPresetTree(style.pattern, `${scopedId}-base`, heatmapLevelPatternRenderOptions(style));
  if (tile === undefined) {return [];}
  return [
    tile,
    el("pattern", { id: scopedId, href: `#${scopedId}-base`, "xlink:href": `#${scopedId}-base`, patternTransform: `translate(${phaseX} ${phaseY})` }),
  ];
});

/** The pattern tiles and the separator gradient for the defs host; null when neither is configured. */
const heatmapResources = (
  {
    hasPattern,
    levelStyles,
    margin,
    patternIdPrefix,
    separatorGradientId,
    separatorLayout,
    separatorSpan,
    separatorStyle
  }
) => {
  const patterns = hasPattern ? patternNodes(levelStyles, patternIdPrefix, margin.left, margin.top) : null;
  const gradient = separatorStyle?.gradient === undefined || separatorLayout === null ? null : (
    // Vertical stroke gradient in user space; sized to the line span (see definition `separatorSpan`).
    el(
      "linearGradient",
      { id: separatorGradientId, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: margin.top + separatorSpan.y1, y2: margin.top + separatorSpan.y2 },
      buildHeatmapSeparatorGradientStops(separatorStyle.gradient, separatorStyle.strokeOpacity ?? 1).map((stop) =>
        el("stop", { offset: stop.offset, "stop-color": stop.color, "stop-opacity": stop.opacity }, [], { key: stop.offset })),
    )
  );
  if (patterns === null && gradient === null) {return null;}
  return [...(patterns ?? []), gradient];
};

// bklit heatmap-chart.tsx:482-497: the label box is the plot area (margin-inset), not the whole surface.
const loadingLabelBoxStyle = (margin, width, height) => ({
  height: px(Math.max(height - margin.top - margin.bottom, 0)),
  left: px(margin.left),
  "pointer-events": "none",
  position: "absolute",
  top: px(margin.top),
  width: px(Math.max(width - margin.left - margin.right, 0))
});

// Hover emphasis is a fixed styles.css rule set keyed on host `data-hm-hover` (cell | level) plus one scoped rule for the hovered cell or level
// (hover-attrs.ts); opacity/scale props are host CSS vars. The tween is the hover profile's (styles.css `--bkm-hover-dur`), not a host var.
const hoverVars = params => ({
  "--bkm-hm-active-s": params.activeScale,
  "--bkm-hm-inactive-o": params.inactiveOpacity,
  "--bkm-hm-inactive-s": params.inactiveScale,
  "--bkm-hm-show-delay": `${params.showDelay}ms`,
  "--bkm-hm-hide-delay": `${params.hideDelay}ms`
});

/** One chart's pass builder. */
export function createHeatmapPass(
  {
    idPrefix,
    getScene
  }
) {
  const config = createChartConfig();
  const columnModel = createColumnModel();
  const dayLabelsCell = memoCell();
  const displayRangeCell = memoCell();
  const cellDataCell = memoCell();
  const separatorSpanCell = memoCell();
  const revealEpochCell = memoCell();
  const cellLayerCell = memoCell();
  const hoverLookCell = memoCell();
  const definitionCell = memoCell();
  const tooltipBodyOf = createHeatmapTooltipBody();
  const containerStyleCell = memoCell();
  const hoverStyleCell = memoCell();
  const hostStyleCell = memoCell();
  const innerStyleCell = memoCell();
  const resourcesCell = memoCell();
  const loadingLabelCell = memoCell();
  const labelClassesCell = memoCell();
  return ({ props, table, liveWidth, liveHeight }) => {
    const {
      data, layout = "fluid", binSize = 0, gap = 2, colorScale: colorScaleProp, margin: marginProp, weekStartDay = 0, xDomain, levelColors, levelStyles,
      status = "ready", animationDuration = HEATMAP_DEFAULT_ENTER_DURATION_MS, enterTransition, enterStaggerScale = 1,
      revealSignature = "", loadingCellMaxOpacity = HEATMAP_DEFAULT_LOADING_CELL_MAX_OPACITY, loadingCellRandomness = HEATMAP_DEFAULT_LOADING_CELL_RANDOMNESS,
      loadingLabel, animate = true, loadingOpacity = HEATMAP_LOADING_CHART_OPACITY, showLoadingCells = true, ariaDescription, ariaLabel, aspectRatio,
      columnSeparators, sizingColumnCount,
    } = props;

    const { cellsProps, hasXAxis, hasYAxis, margin, separatorConfig, separatorStyle, tooltipConfig, xAxisClassName, yAxis } = config(table, columnSeparators, marginProp);
    const { colorScale, columns, fillScale, hasPattern, resolvedLevelStyles, separatorLayout } = columnModel({ colorScaleProp, data, levelColors, levelStyles, separatorConfig, weekStartDay, xDomain });
    const { cellSize, chartHeight, chartWidth, columnCount, innerHeight, innerWidth, isRenderable, rowCount } = computeHeatmapMetrics({
      binSize, columns, layout, liveHeight, liveWidth, margin, separatorLayout, sizingColumnCount: xDomain === undefined ? undefined : sizingColumnCount,
    });
    const hideGhostCells = cellsProps?.hideGhostCells ?? true;
    const dayLabels = dayLabelsCell([weekStartDay], () => getHeatmapDayLabels(weekStartDay));
    const displayRange = displayRangeCell([columns, hideGhostCells], () => (hideGhostCells ? resolveHeatmapDisplayRange(columns) : undefined));
    const cellData = cellDataCell([cellSize, columns, dayLabels, displayRange, separatorLayout], () => buildCellData({ cellSize, columns, dayLabels, displayRange, layout: separatorLayout }));

    const patternIdPrefix = hasPattern ? `${idPrefix}-hm` : undefined;
    const interactive = cellsProps?.interactive ?? true;
    const animateCells = animate && animationDuration > 0;
    const separatorGradientId = `${idPrefix}-hm-sep`;
    const separatorSpan = separatorSpanCell(
      [innerHeight, margin.top, separatorStyle?.paddingY, separatorStyle?.startOffset],
      () => getHeatmapSeparatorLineY({ innerHeight, marginTop: margin.top, paddingY: separatorStyle?.paddingY, startOffset: separatorStyle?.startOffset }),
    );
    const revealEpoch = revealEpochCell([revealSignature], () => hashSignature(revealSignature));

    // The cells' motion is the cell layer's (cell-layer.ts), read from the drawn cells: the entrance settings never redraw.
    const cellLayer = cellLayerCell([status, animate, animateCells, showLoadingCells, animationDuration, enterTransition, enterStaggerScale, columnCount, revealSignature, loadingCellMaxOpacity], () => ({
      animate, enter: animateCells, loadingCellMaxOpacity, revealKey: revealSignature, shimmer: animate && showLoadingCells, status,
      timing: resolveHeatmapWaveTiming({ animationDurationMs: animationDuration, columnCount, enterStaggerScale, enterTransition }),
    }));

    // The deps are React's: `loadingCellRandomness`, `animate` and `showLoadingCells` are read but don't rebuild the definition.
    // The plot past the grid (`layout="fill"` fitting the height, `sizingColumnCount`, a `binSize` on a filled width): bklit leaves it empty
    // right of and below the cells, so the band scales get it as margin.
    const slackRight = plotSlack(chartWidth - margin.left - margin.right - innerWidth);
    const slackBottom = plotSlack(chartHeight - margin.top - margin.bottom - innerHeight);
    const definition = definitionCell([
      cellData, cellSize, columns, cellsProps, dayLabels, gap, innerWidth, slackRight, slackBottom,
      interactive, separatorLayout, resolvedLevelStyles, margin, patternIdPrefix, revealSignature, separatorStyle, separatorGradientId, separatorSpan, hasXAxis, hasYAxis, status,
      tooltipConfig, yAxis, getScene,
    ], () => buildHeatmapDefinition({
      getScene,
      cellData, cellSize, columns, cornerRadius: cellsProps?.cornerRadius ?? 2, dayLabels,
      gap, slack: { bottom: slackBottom, right: slackRight },
      innerWidth, interactive, layout: separatorLayout, levelStyles: resolvedLevelStyles, margin, patternIdPrefix, revealKey: revealSignature, cellRenderer: cellsProps?.renderer,
      rowOpacity: cellsProps?.rowOpacity, separator: separatorStyle, separatorGradientId, separatorSpan, showXAxis: hasXAxis, showYAxis: hasYAxis, status, tooltipClassName: "",
      loadingCellRandomness, loadingShimmer: animate && showLoadingCells, tooltipEnabled: tooltipConfig !== null, tooltipInstant: tooltipConfig?.instant ?? false, tooltipHideDelay: heatmapTooltipHold(tooltipConfig), yAxis,
    }));

    const tooltipBody = tooltipBodyOf(cellData, tooltipConfig);

    const containerStyle = containerStyleCell([aspectRatio], () => ({
      ...(aspectRatio !== undefined && aspectRatio.length > 0 ? { "aspect-ratio": aspectRatio } : {}),
      height: "100%",
      position: "relative",
      width: "100%"
    }));

    const resources = resourcesCell(
      [hasPattern, resolvedLevelStyles, margin, patternIdPrefix, separatorGradientId, separatorLayout, separatorSpan, separatorStyle],
      () => heatmapResources({ hasPattern, levelStyles: resolvedLevelStyles, margin, patternIdPrefix, separatorGradientId, separatorLayout, separatorSpan, separatorStyle }),
    );

    const activeScale = cellsProps?.activeScale ?? 1;
    const inactiveOpacity = cellsProps?.inactiveOpacity ?? HEATMAP_INACTIVE_OPACITY;
    const inactiveScale = cellsProps?.inactiveScale ?? 1;
    const showDelay = tooltipConfig?.showDelay ?? 0;
    const hideDelay = tooltipConfig?.hideDelay ?? HEATMAP_TOOLTIP_HIDE_DELAY_MS;
    const hoverStyle = hoverStyleCell([activeScale, inactiveOpacity, inactiveScale, showDelay, hideDelay], () => hoverVars({ activeScale, hideDelay, inactiveOpacity, inactiveScale, showDelay }));
    // bklit gates cell emphasis on these props (heatmap-cells.tsx:500-508, isHeatmapHoverEffectEnabled): with all three at 1 nothing dims,
    // so the host attributes are not written (each write restyles every cell and replays a no-op none -> scale(1) transition).
    const hoverEffect = isHeatmapHoverEffectEnabled({ activeScale, inactiveOpacity, inactiveScale });
    // bklit dims the chart to `loadingOpacity` while loading (and while concealing the ready cells on the way back to loading).
    const dimmed = status === "loading" && loadingOpacity !== 1;
    const hostStyle = hostStyleCell([containerStyle, hoverStyle, interactive, dimmed, loadingOpacity], () => ({
      ...containerStyle, ...(interactive ? hoverStyle : {}), ...(dimmed ? { opacity: loadingOpacity } : {}),
    }));
    const innerStyle = innerStyleCell([gap], () => ({
      position: "relative",
      "margin-bottom": px(-gap / 2)
    }));

    const showLoadingLabel = (loadingLabel ?? "").trim().length > 0 && status === "loading";
    const label = loadingLabelCell([showLoadingLabel, loadingLabel, margin, chartWidth, chartHeight], () =>
      (showLoadingLabel ? { boxStyle: loadingLabelBoxStyle(margin, chartWidth, chartHeight), text: loadingLabel ?? "" } : null));

    return {
      status,
      cellsProps,
      interactive,
      columnCount,
      rowCount,
      chartWidth,
      chartHeight,
      surfaceHeight: chartHeight + gap / 2,
      isRenderable,
      definition,
      tooltipBody,
      ariaLabel: ariaLabel ?? cellsProps?.ariaLabel ?? "Heatmap chart",
      ariaDescription: ariaDescription ?? cellsProps?.ariaDescription,
      resources,
      loadingLabel: label,
      hoverEmphasis: interactive && hoverEffect,
      hoverLook: hoverLookCell([inactiveScale, activeScale, separatorLayout, separatorStyle], () => ({
        decor: separatorLayout !== null && separatorStyle !== null, scaled: inactiveScale !== 1 || activeScale !== 1,
      })),
      cellLayer,
      hostStyle,
      innerStyle,
      tooltipGlide: heatmapTooltipGlide(tooltipConfig),
      labelClasses: labelClassesCell([hasXAxis, xAxisClassName, hasYAxis, yAxis.className, separatorStyle?.labelClassName, separatorStyle?.className], () => {
        const classes = {
          separatorLabel: separatorStyle?.labelClassName || undefined,
          separatorLine: separatorStyle?.className || undefined,
          x: (hasXAxis && xAxisClassName) || undefined,
          y: (hasYAxis && yAxis.className) || undefined,
        };
        return Object.values(classes).some((value) => value !== undefined) ? classes : null;
      }),
      context: {
        animateCells, animationDuration, ariaDescription, ariaLabel, cellSize, status, colorScale, hasCustomColorScale: colorScaleProp !== undefined, columnCount, columns,
        enterStaggerScale, enterTransition, fillScale, gap, height: chartHeight, innerHeight, innerWidth, isRenderable, levelStyles: resolvedLevelStyles,
        loadingCellMaxOpacity, loadingCellRandomness, loadingLabel, loadingOpacity, margin, revealEpoch, rowCount, separator: separatorStyle, separatorLayout,
        showLoadingCells, tooltip: tooltipConfig, weekStartDay, width: chartWidth, yAxis,
      },
    };
  };
}
