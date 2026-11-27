// The heatmap's context constants, its hover coordinator and the `useHeatmap()` value built from plain inputs (react/heatmap/context.tsx
// provides them). The builder holds each field's identity the way React's memoised hooks did, so the value keeps its object until an
// input changes (readers key effects on it).
import { memoCell } from "../memo";
import { HOVER_TRANSITION_CSS } from "../motion/springs";
import { getHeatmapTimeExtent } from "./columns";
import { columnStartX } from "./definition";
import { linearScale, timeScale } from "./scales";

export const DEFAULT_MARGIN = { bottom: 0, left: 40, right: 16, top: 28 };

export const HEATMAP_INACTIVE_OPACITY = 0.3;
/** The legend swatches' hover fade: bklit 0.22s cubic-bezier(0.4, 0, 0.2, 1); the snappy variant: the hover profile. */
export const HEATMAP_INACTIVE_TRANSITION_CSS = HOVER_TRANSITION_CSS;

const EMPTY_INTERACTION = { hoveredCell: null, hoveredLegendLevel: null, tooltipData: null };

const sameGridPosition = (prev, next) => prev.column === next.column && prev.row === next.row;

const sameCell = (prev, next) => prev === next || (prev !== null && next !== null && sameGridPosition(prev, next));

const sameTooltipData = (prev, next) => sameGridPosition(prev, next) && prev.count === next.count;

const sameTooltip = (prev, next) => prev === next || (prev !== null && next !== null && sameTooltipData(prev, next));

const isBlank = state => state.hoveredCell === null && state.hoveredLegendLevel === null && state.tooltipData === null;

export const createHeatmapHoverCoordinator = () => {
  let state = EMPTY_INTERACTION;
  const listeners = new Set();
  const commit = next => {
    if (next === state) {return;}
    state = next;
    for (const listener of listeners) {listener();}
  };
  return {
    clearInteraction: () => { commit(state === EMPTY_INTERACTION || isBlank(state) ? state : EMPTY_INTERACTION); },
    getHoveredCell: () => state.hoveredCell,
    getHoveredLegendLevel: () => state.hoveredLegendLevel,
    getSnapshot: () => state,
    getTooltipData: () => state.tooltipData,
    setHoveredCell: (cell) => { commit(sameCell(state.hoveredCell, cell) ? state : { ...state, hoveredCell: cell }); },
    setHoveredLegendLevel: (level) => { commit(state.hoveredLegendLevel === level ? state : { ...state, hoveredLegendLevel: level }); },
    setTooltipData: (data) => { commit(sameTooltip(state.tooltipData, data) ? state : { ...state, tooltipData: data }); },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
};

/** The coordinator a chart uses: the one an enclosing interaction provider shares, else its own. */
export const resolveHeatmapCoordinator = (upstream, own) => upstream ?? own;

// The hovered cell and tooltip mirror the renderer's focus (`onFocusChange`), which drops a pointer-owned
// focus on leave and keeps a keyboard-held one until blur, so leave never clears them here.
// The legend swatches live outside the chart surface, hence the legend level is cleared here.
/** The interaction boundary's pointer leave: clears the legend level a separate `HeatmapLegend` published. */
export const leaveHeatmapBoundary = coordinator => {
  coordinator.setHoveredLegendLevel(null);
};

const NO_TIME_EXTENT = [/* @__PURE__ */ new Date(0), /* @__PURE__ */ new Date(0)];

/** One builder per chart, fed on every pass: the overlay scales and the `useHeatmap()` value. */
export function createHeatmapContext() {
  const xScaleCell = memoCell();
  const yScaleCell = memoCell();
  const timeExtentCell = memoCell();
  const timeXScaleCell = memoCell();
  const brushYScaleCell = memoCell();
  const valueCell = memoCell();
  return (input) => {
    const {
      containerRef, animateCells, animationDuration, ariaDescription, ariaLabel, cellSize, status, colorScale, hasCustomColorScale, columnCount, columns,
      enterStaggerScale, enterTransition, fillScale, gap, height, innerHeight, innerWidth, isRenderable, levelStyles, loadingCellMaxOpacity, loadingCellRandomness,
      loadingLabel, loadingOpacity, margin, revealEpoch, rowCount, separator, separatorLayout, showLoadingCells, tooltip, weekStartDay, width, yAxis,
    } = input;
    const xScale = xScaleCell([cellSize, separatorLayout], () => (column) => columnStartX(column, cellSize, separatorLayout));
    const yScale = yScaleCell([cellSize], () => (row) => row * cellSize);
    const timeExtent = timeExtentCell([columns], () => getHeatmapTimeExtent(columns));
    const timeXScale = timeXScaleCell([timeExtent, innerWidth], () => timeScale(timeExtent ?? NO_TIME_EXTENT, [0, innerWidth]));
    const brushYScale = brushYScaleCell([innerHeight], () => linearScale([0, 1], [innerHeight, 0]));
    return valueCell(
      [
        containerRef, brushYScale, timeXScale, xScale, yScale,
        animateCells, animationDuration, ariaDescription, ariaLabel, cellSize, status, colorScale, hasCustomColorScale, columnCount, columns, enterStaggerScale,
        enterTransition, fillScale, gap, height, innerHeight, innerWidth, isRenderable, levelStyles, loadingCellMaxOpacity, loadingCellRandomness,
        loadingLabel, loadingOpacity, margin, revealEpoch, rowCount, separator, separatorLayout, showLoadingCells, tooltip,
        weekStartDay, width, yAxis,
      ],
      () => ({
        brushYScale, containerRef, timeXScale, xScale, yScale,
        animateCells, animationDuration, ariaDescription, ariaLabel, binHeight: cellSize, binWidth: cellSize,
        chartPhase: status === "loading" ? "loading" : "ready", chartStatus: status, colorScale, columnCount, data: columns, enterStaggerScale, enterTransition,
        fillScale, fixedWidth: undefined, gap, hasCustomColorScale, height, innerHeight, innerWidth,
        isLoaded: status !== "loading", isReady: isRenderable, levelStyles, loadingCellMaxOpacity, loadingCellRandomness, loadingLabel,
        loadingOpacity, margin, revealEpoch, revealMode: null, rowCount, separator, separatorLayout, showLoadingCells,
        showLoadingLabel: (loadingLabel ?? "").trim().length > 0 && status === "loading", tooltip, weekStartDay, width,
        yLabelFormat: yAxis.labelFormat, yRowOpacity: yAxis.rowOpacity, yTickFilter: yAxis.tickFilter,
      }),
    );
  };
}
