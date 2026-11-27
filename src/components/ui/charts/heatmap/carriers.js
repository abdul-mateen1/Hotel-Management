"use client";;
import { defineCarrier } from "../kit/role";

/** Configures the grid of cells (corner radius, hover dimming, row opacity). Renders nothing itself; `HeatmapChart` reads its props. Required for the grid to draw. */
const HeatmapCells = /* @__PURE__ */ defineCarrier("heatmapCells", "HeatmapCells");
/** Shows month labels above the grid. Renders nothing itself; `HeatmapChart` reads its presence. */
const HeatmapXAxis = /* @__PURE__ */ defineCarrier("heatmapXAxis", "HeatmapXAxis");
/** Shows weekday labels left of the grid; they follow `weekStartDay` on `HeatmapChart`. Renders nothing itself; `HeatmapChart` reads its props. */
const HeatmapYAxis = /* @__PURE__ */ defineCarrier("heatmapYAxis", "HeatmapYAxis");
/** Enables the hover and keyboard tooltip showing the date and contribution count of a cell. Renders nothing itself; `HeatmapChart` reads its props. */
const HeatmapTooltip = /* @__PURE__ */ defineCarrier("heatmapTooltip", "HeatmapTooltip");
/** Draws vertical separators between groups of columns (every N columns or per quarter), with optional quarter labels. Renders nothing itself; `HeatmapChart` reads its props. */
const HeatmapSeparator = /* @__PURE__ */ defineCarrier("heatmapSeparator", "HeatmapSeparator");


export { HeatmapCells, HeatmapSeparator, HeatmapTooltip, HeatmapXAxis, HeatmapYAxis };
