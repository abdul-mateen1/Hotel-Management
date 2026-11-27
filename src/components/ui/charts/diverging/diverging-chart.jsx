// Bklit-style DivergingBarChart on TanStack Charts: React's adapter is the shared mark chart's (../mark-chart/mark-chart.tsx) over the
// diverging family (core/diverging/diverging.ts); its carriers render nothing, the chart reads their props.
"use client";;
import { DIVERGING_FAMILY, DIVERGING_ROLES } from "../core/diverging/diverging";
import { defineCarrier } from "../kit/role";
import { createMarkChart, createMarkChartLoading } from "../mark-chart/mark-chart";

/**
 * Diverging bar chart: one horizontal bar per row, its ordered segments centred on a neutral point (a Likert scale), split by a zero rule.
 * Hover lights a segment's series in every bar. Compose it with a `DivergingSegment` per response, `DivergingLabels`, `Grid`, `XAxis`, `YAxis` and `ChartTooltip`.
 */
export const DivergingBarChart = /* @__PURE__ */ createMarkChart(DIVERGING_FAMILY, "DivergingBarChart");

/** Ready-made loading placeholder for a diverging bar chart: shorthand for `<DivergingBarChart status="loading" />` with no data, drawing shimmering muted bars either side of the centre line. */
export const DivergingBarChartLoading = /* @__PURE__ */ createMarkChartLoading(DIVERGING_FAMILY, DivergingBarChart, "DivergingBarChartLoading");

/**
 * One ordered segment of the diverging bars (a response on the scale), its values read from `dataKey`. It renders nothing itself; place it inside `DivergingBarChart`.
 */
export const DivergingSegment = /* @__PURE__ */ defineCarrier(DIVERGING_ROLES.segment, "DivergingSegment");

/** Each segment's share inside it, where it fits. It renders nothing itself; place it inside `DivergingBarChart`. */
export const DivergingLabels = /* @__PURE__ */ defineCarrier(DIVERGING_ROLES.labels, "DivergingLabels");
