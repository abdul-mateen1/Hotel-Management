// TooltipDot / TooltipIndicator: config carriers, since natively the hover dot and crosshair are the chart's own marks.
// Their style props merge into the tooltip config `buildCartesianDefinition` maps onto them; x / y / visible are ignored.
import { isNumber, isString } from "../guards";
import { propsFor } from "../carriers/table";

const fadeEdgesOf = fadeEdges => {
  if (isString(fadeEdges)) {
    return fadeEdges;
  }
  return fadeEdges === false ? "none" : undefined;
};

const WIDTHS = /* @__PURE__ */ new Map([["line", 1], ["thin", 2], ["medium", 4], ["thick", 8]]);

export const resolveIndicatorWidth = width => isNumber(width) ? width : WIDTHS.get(width ?? "line") ?? 1;

/** Carrier overrides folded into the `<ChartTooltip>` props (explicit ChartTooltip props win). */
export const mergeTooltipCarriers = (tooltip, table) => {
  if (tooltip === undefined) {
    return undefined;
  }
  const dot = propsFor(table, "tooltipDot").at(0);
  const indicator = propsFor(table, "tooltipIndicator").at(0);
  const fromCarriers = {};
  if (dot !== undefined) {
    fromCarriers.showDots = dot.visible !== false;
    fromCarriers.dotSize = dot.size;
    fromCarriers.dotStrokeWidth = dot.strokeWidth;
    fromCarriers.dotColor = dot.color;
    fromCarriers.dotVariant = dot.variant;
  }
  if (indicator !== undefined) {
    fromCarriers.showCrosshair = indicator.visible !== false;
    fromCarriers.indicatorColor = indicator.colorEdge;
    fromCarriers.indicatorDasharray = indicator.strokeDasharray;
    fromCarriers.indicatorWidth = indicator.width;
    fromCarriers.indicatorFadeEdges = fadeEdgesOf(indicator.fadeEdges);
    fromCarriers.indicatorFadeLength = indicator.fadeLength;
  }
  const defined = Object.fromEntries(Object.entries(fromCarriers).filter(([, v]) => v !== undefined));
  return { ...defined, ...tooltip };
};
