// Per-ring arc generator for radialArc({ generator }): each row carries its own radii, which stock radialArc cannot express per datum.
// bklit's hover scale is a CSS transform on each ring's <g> (ring-chart.tsx), not geometry; focus hit-tests the static radii.
import { arc as d3Arc } from "d3-shape";

const ringArcGenerator = (fit) =>
  () => d3Arc()
    .startAngle((row) => row.startAngle)
    .endAngle((row) => row.endAngle)
    .innerRadius((row) => row.innerRadius * fit)
    .outerRadius((row) => row.outerRadius * fit)
    .cornerRadius((row) => row.cornerRadius * fit);

export { ringArcGenerator };
