"use client";;
// Public bklit chart context (`ChartProvider`, `useChart`, ...) re-expressed over what the native chart reports: data, measured size, margin, resolved domains
// (as d3 scales), series config and the focused row (native `onFocusChange`). Nothing is read from the DOM.
import { createContext, useContext, useMemo } from "react";
import { DEFAULT_Y_AXIS_ID } from "../../core/cartesian/series";

const StableContext = /* @__PURE__ */ createContext(null);
const HoverContext = /* @__PURE__ */ createContext(null);

const STABLE_KEYS = [
  "data",
  "renderData",
  "xScale",
  "yScale",
  "yScales",
  "width",
  "height",
  "innerWidth",
  "innerHeight",
  "margin",
  "containerRef",
  "lines",
  "animationDuration",
  "isLoaded",
  "chartPhase",
  "chartStatus",
  "yDomainTargetByAxis",
  "referenceAreas",
  "xAccessor",
  "dateLabels",
  "xDomain",
  "xDomainSlotCount",
  "columnWidth",
  "bandWidth",
  "barScale",
  "barXAccessor",
  "orientation",
  "stacked",
  "stackOffsets",
  "composedBarDataKeys",
  "composedBarSize",
  "composedMaxBarSize",
  "composedBarGap",
  "composedStacked",
  "composedStackGap"
];

/** @internal */
export function ChartProvider(
  {
    children,
    value
  }
) {
  const { tooltipData, setTooltipData, selection, clearSelection, hoveredBarIndex, setHoveredBarIndex, hoveredCandleIndex, setHoveredCandleIndex, ...rest } = value;
  // The stable slice is rebuilt from field identities, so a focus move does not bust it.
  const stable = useMemo(() => rest, // eslint-disable-next-line react-hooks/exhaustive-deps
  STABLE_KEYS.map((key) => rest[key]));
  const hover = useMemo(
    () => ({ tooltipData, setTooltipData, selection, clearSelection, hoveredBarIndex, setHoveredBarIndex, hoveredCandleIndex, setHoveredCandleIndex }),
    [tooltipData, setTooltipData, selection, clearSelection, hoveredBarIndex, setHoveredBarIndex, hoveredCandleIndex, setHoveredCandleIndex]
  );
  return (
    <StableContext.Provider value={stable}>
      <HoverContext.Provider value={hover}>{children}</HoverContext.Provider>
    </StableContext.Provider>
  );
}

const MISSING =
  " must be used within a ChartProvider. Make sure your component is rendered inside the tooltip content or children of <LineChart> or <AreaChart>.";

export function useChartStable() {
  const context = useContext(StableContext);
  if (!context) {
    throw new Error(`useChartStable${MISSING}`);
  }
  return context;
}

/** Like `useChartStable`, but `null` outside a chart (standalone loading parts take explicit sizes instead). */
export function useOptionalChartStable() {
  return useContext(StableContext);
}

export function useChartHover() {
  const context = useContext(HoverContext);
  if (!context) {
    throw new Error(`useChartHover${MISSING}`);
  }
  return context;
}

/** Merged stable + hover context; re-renders on every focus move. */
export function useChart() {
  const stable = useChartStable();
  const hover = useChartHover();
  return useMemo(() => ({ ...stable, ...hover }), [stable, hover]);
}

/** Y-scale for a series axis (`yAxisId` on Line / Area / YAxis). */
export function useYScale(yAxisId) {
  const { yScales, yScale } = useChartStable();
  const id = yAxisId == null || yAxisId === "" ? DEFAULT_Y_AXIS_ID : String(yAxisId);
  return yScales[id] ?? yScale;
}
