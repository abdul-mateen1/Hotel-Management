// <ChartDataTable>: the chart's data as an accessible HTML table, a carrier child of any chart (core/a11y/data-table.ts). Like ChartTooltip it
// draws nothing itself: the chart reads its props and its surface writes the table beside the svg (core/a11y/layer.ts), from the chart's own
// description (core/a11y/describe.ts).
import { DATA_TABLE_ROLE } from "../core/a11y/data-table";
import { defineCarrier } from "./role";

/**
 * The chart's data as a table: visually hidden for screen readers by default; `toggle` adds a "View as table" button that swaps the chart
 * for the table in its box; `open` shows it from a control of your own. Place it among the chart's children.
 */
export const ChartDataTable = /* @__PURE__ */ defineCarrier(DATA_TABLE_ROLE, "ChartDataTable");
