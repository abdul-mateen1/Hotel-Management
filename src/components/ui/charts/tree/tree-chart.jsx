// Bklit-style TreeChart on TanStack Charts: React's adapter is the shared mark chart's (../mark-chart/mark-chart.tsx) over the
// tree family (core/tree/tree.ts); its carriers render nothing, the chart reads their props.
"use client";;
import { TREE_FAMILY, TREE_ROLES } from "../core/tree/tree";
import { defineCarrier } from "../kit/role";
import { createMarkChart, createMarkChartLoading } from "../mark-chart/mark-chart";

/**
 * Tree chart: a hierarchy as nodes and links, a tidy tree or a dendrogram, horizontal, vertical or radial.
 * Hover lights a node's lineage to the root; click a branch to fold it away and back. Compose it with `TreeLabels` and `ChartTooltip`.
 */
export const TreeChart = /* @__PURE__ */ createMarkChart(TREE_FAMILY, "TreeChart");

/** Ready-made loading placeholder for a tree chart: shorthand for `<TreeChart status="loading" />` with no data, drawing shimmering muted nodes and links. */
export const TreeChartLoading = /* @__PURE__ */ createMarkChartLoading(TREE_FAMILY, TreeChart, "TreeChartLoading");

/** Each node's name beside it. It renders nothing itself; place it inside `TreeChart`. */
export const TreeLabels = /* @__PURE__ */ defineCarrier(TREE_ROLES.labels, "TreeLabels");
