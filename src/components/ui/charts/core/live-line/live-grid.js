// bklit's `<Grid>` inside a LiveLineChart: the chart hands every child its live y scale (live-line-chart.tsx:556-600, ChartProvider) and draws
// Grid first, among the clip-excluded layers (chart-child-passthrough.ts:131-140, live-line-chart.tsx:621), so the rows sit under the line at `yScale.ticks(numTicksRows)` across the
// plot's inner width and move with the y domain. The rows are laid out at the frame's resting domain and ride the path's y reprojection (live-css.ts
// `.bkm-live-rp`) on the roll's clock, as the tail does, so they stay locked to the line while the domain eases. One createMark: the native scale grid
// spans the narrower rolling plot (live-geometry.ts rollEdge), not bklit's inner width.
import { createMark } from "@tanstack/charts";
import { warnOnce } from "../carriers/registry";
import { gridLineStyle } from "../cartesian/grid-guides";
import { scaleLinear } from "../scales";

/** bklit `Grid` `numTicksRows` default (grid.tsx:99). */
const DEFAULT_ROW_TICKS = 5;

/** bklit `hideEdgeTicks` (grid.tsx:71-76). */
const withoutEdges = (ticks, hide) => (hide && ticks.length > 2 ? ticks.slice(1, -1) : ticks);

export function liveGrid(
  {
    id,
    grid,
    yDomain,
    left,
    right,
    parity
  }
) {
  if (grid.vertical === true) {
    // Accepted divergence: bklit's columns are `xScale.ticks(numTicksColumns)` of the scrolling time scale; here only the rows are drawn.
    warnOnce("LiveLineChart draws a Grid's horizontal rows only: `vertical` columns are not drawn.");
  }
  const rows = grid.horizontal === false ? [] : withoutEdges(grid.rowTickValues ?? scaleLinear().domain([yDomain[0], yDomain[1]]).ticks(grid.numTicksRows ?? DEFAULT_ROW_TICKS), grid.hideHorizontalEdgeLines === true);
  const highlight = grid.horizontal === false ? [] : (grid.highlightRowValues ?? []);
  const style = gridLineStyle(grid);
  const highlightStyle = {
    stroke: grid.highlightRowStroke ?? "var(--chart-foreground-muted)",
    strokeDasharray: (grid.highlightRowStrokeDasharray ?? "0").replace(",", " "),
    strokeOpacity: grid.highlightRowStrokeOpacity ?? 1,
    strokeWidth: grid.highlightRowStrokeWidth ?? 1,
  };
  return createMark(() => ({
    id,
    // No channels: the grid never influences either domain.
    channels: {},
    render: ({ scales }) => {
      const rules = (values, kind, paint) => values.flatMap(value => {
        const y = scales.y.map(value);
        return Number.isFinite(y) ? [{ kind: "rule", key: `${id}:${kind}:${value}`, x1: left, x2: right, y1: y, y2: y, style: paint }] : [];
      });
      const children = [];
      if (rows.length > 0) {
        // bklit masks the rows with its 0/10/90/100% left-to-right fade (grid.tsx:180-201, :248) and not the highlight rows (:273-296): styles.css.
        children.push({ kind: "group", key: `${id}:rows`, className: grid.fadeHorizontal === false ? "bkm-live-grid-rows" : "bkm-live-grid-rows bkm-live-grid-fade", children: [{ kind: "group", key: `${id}:rows-rp`, className: "bkm-live-rp", children: rules(rows, "row", style) }] });
      }
      if (highlight.length > 0) {
        children.push({ kind: "group", key: `${id}:highlight-rp`, className: "bkm-live-rp", children: rules(highlight, "highlight", highlightStyle) });
      }
      return { nodes: children.length > 0 ? [{ kind: "group", key: id, className: `bkm-live-grid bkm-tp${parity}`, ariaHidden: true, children }] : [], points: [] };
    },
  }), false);
}
