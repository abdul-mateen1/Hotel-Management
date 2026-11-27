// Static painted-geometry arc generator for radialArc({ generator }): native `states` style paint only (gap #31: the charts use none), so bklit's translate pop-out
// (pie-chart.tsx) and `grow` effect (kit/polar/polar-dim.ts: a scale for a pie, a `d` variant for a donut) are CSS.
import { arc as d3Arc } from "d3-shape";

const CENTER_EPSILON_PX = 0.5;

const buildBaseArc = (row, outerRadius) => d3Arc()
  .startAngle((datum) => datum.startAngle)
  .endAngle((datum) => datum.endAngle)
  .padAngle((datum) => datum.padAngle)
  // A true zero inner radius ends the outline at the exact centre, whose angle (atan2(0, -0)) is 180deg: the native
  // radial-sweep entrance reads it as part of the slice and over-sweeps, revealing later slices too early.
  .innerRadius(Math.max(row.innerRadius, CENTER_EPSILON_PX))
  .outerRadius(outerRadius)
  .cornerRadius(row.cornerRadius);

const pieArcGenerator = (options) =>
  layout => buildBaseArc(options, layout.radius);

/** Slice outline at an explicit outer radius (the grown variant for donuts, built once per slice on the host, not on hover). */
const pieArcPath = (options, outerRadius, row) => buildBaseArc(options, outerRadius)(row) ?? "";

export { pieArcGenerator, pieArcPath };
