// The funnel chart's props with their defaults applied (a default replaces only an `undefined` prop, as a destructuring default does).
// The controller resolves them on every pass (controller.ts).
import { intFmt } from "../format";

const fmtPct = pct => `${Math.round(pct)}%`;

const or = (value, fallback) => (value === undefined ? fallback : value);

export const resolveFunnelProps = p => ({
  ...p,
  color: or(p.color, "var(--chart-1)"),
  edges: or(p.edges, "curved"),
  formatPercentage: or(p.formatPercentage, fmtPct),
  formatValue: or(p.formatValue, intFmt),
  gap: or(p.gap, 4),
  grid: or(p.grid, false),
  labelAlign: or(p.labelAlign, "center"),
  labelLayout: or(p.labelLayout, "spread"),
  layers: or(p.layers, 3),
  orientation: or(p.orientation, "horizontal"),
  showLabels: or(p.showLabels, true),
  showPercentage: or(p.showPercentage, true),
  showValues: or(p.showValues, true),
  staggerDelay: or(p.staggerDelay, 0.12)
});
