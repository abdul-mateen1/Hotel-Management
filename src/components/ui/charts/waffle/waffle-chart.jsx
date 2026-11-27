// Bklit-style WaffleChart on TanStack Charts: React's adapter is the shared mark chart's (../mark-chart/mark-chart.tsx) over the
// waffle family (core/waffle/waffle.ts).
"use client";;
import { WAFFLE_FAMILY } from "../core/waffle/waffle";
import { createMarkChart, createMarkChartLoading } from "../mark-chart/mark-chart";

/**
 * Waffle chart: shares as countable units, a grid of equal cells filled category by category (cumulative rounding keeps the total).
 * Hover lights a category and dims the rest; cells past the categories' sum are a muted track. Compose it with `ChartTooltip`.
 */
export const WaffleChart = /* @__PURE__ */ createMarkChart(WAFFLE_FAMILY, "WaffleChart");

/** Ready-made loading placeholder for a waffle chart: shorthand for `<WaffleChart status="loading" />` with no data, drawing its grid of shimmering muted cells. */
export const WaffleChartLoading = /* @__PURE__ */ createMarkChartLoading(WAFFLE_FAMILY, WaffleChart, "WaffleChartLoading");
