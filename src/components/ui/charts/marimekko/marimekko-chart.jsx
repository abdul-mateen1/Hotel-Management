// Bklit-style MarimekkoChart on TanStack Charts: React's adapter is the shared mark chart's (../mark-chart/mark-chart.tsx) over the
// marimekko family (core/marimekko/marimekko.ts); its carriers render nothing, the chart reads their props.
"use client";;
import { MARIMEKKO_FAMILY, MARIMEKKO_ROLES } from "../core/marimekko/marimekko";
import { defineCarrier } from "../kit/role";
import { createMarkChart, createMarkChartLoading } from "../mark-chart/mark-chart";

/**
 * Marimekko chart: two part-to-whole dimensions, each column as wide as its total's share and its segments stacked to 100% of it.
 * Hover lights a series across the columns and dims the rest. Compose it with `MarimekkoSegment` per series, `MarimekkoLabels`, `Grid`, `XAxis`, `YAxis` and `ChartTooltip`.
 */
export const MarimekkoChart = /* @__PURE__ */ createMarkChart(MARIMEKKO_FAMILY, "MarimekkoChart");

/** Ready-made loading placeholder for a marimekko chart: shorthand for `<MarimekkoChart status="loading" />` with no data, drawing shimmering muted columns of stacked segments. */
export const MarimekkoChartLoading = /* @__PURE__ */ createMarkChartLoading(MARIMEKKO_FAMILY, MarimekkoChart, "MarimekkoChartLoading");

/**
 * One series of the marimekko: a segment in every column, its value read from `dataKey`. It renders nothing itself; place it inside `MarimekkoChart`.
 */
export const MarimekkoSegment = /* @__PURE__ */ defineCarrier(MARIMEKKO_ROLES.segment, "MarimekkoSegment");

/**
 * Each segment's share of its column, inside it where it fits. It renders nothing itself; place it inside `MarimekkoChart`.
 */
export const MarimekkoLabels = /* @__PURE__ */ defineCarrier(MARIMEKKO_ROLES.labels, "MarimekkoLabels");
