// The ring's definition: native radialArc marks (track + progress per ring) inside polar(); the entrance is a CSS track expand (entrance-css.ts)
// plus a progress sweep on its own layer (progress-layer.ts). Plain svg renderer: every mark is `motion: false`, so the motion renderer had
// nothing to drive. Focus is the native annulus strategy (polar/hover.ts). The controller (controller.ts) hosts it.
import { defineChart } from "@tanstack/charts/scene";
import { polar, radialArc } from "@tanstack/charts/polar";
import { erase } from "../erased-types";
import { CHART_PALETTE } from "../palette";
import { createAnnularFocus } from "../polar/hover";
import { ringArcGenerator } from "./arc";
import { ringDecor } from "./features";
import { createProgressLayer } from "./progress-layer";
import { liveRingScale } from "./ring-springs";

export const ringIndexOf = datum => datum.ringIndex;
/** The polar mark's inset: room for the hovered ring's pop. */
export const RING_INSET_PX = 8;
const HIT_SLACK_PX = 0;

export const buildRingDefinition = options => {
  const { rows, fit, size, hoverSource, hostRef, sweep, decor } = options;
  const generator = ringArcGenerator(fit);
  const progressLayer = createProgressLayer({ ...sweep, arc: (row) => generator()(row), rows });
  // One mark per ring layer, tracks first so they share the host's layer: tracks scale in through CSS, progress arcs sweep on their own layer renderer.
  const arcs = [...rows.filter((row) => row.kind === "track"), ...rows.filter((row) => row.kind === "progress")].map((row) => radialArc([row], {
    // radialArc `className` (reference/marks/polar.md); hover/entrance CSS keys on it.
    className: `bkm-rg-arc bkm-rg-${row.ringIndex} bkm-rg-${row.kind}`,
    fill: (datum) => datum.fill,
    generator,
    id: `ring:${row.key}`,
    key: (datum) => `ring:${datum.key}`,
    // No native mark motion: the progress layer redraws the arc path itself (ring/progress-layer.ts), so the leading cap stays rounded.
    motion: false,
    renderer: row.kind === "progress" ? progressLayer : undefined,
  }));
  // bklit hit-tests the painted ring paths exactly (scan: hits end at the painted outer radius), so the targets are the static annuli.
  const targets = rows.flatMap(row => row.kind === "track" ? [{
    endAngle: row.endAngle, index: row.ringIndex, innerRadius: row.innerRadius * fit - HIT_SLACK_PX,
    outerRadius: row.outerRadius * fit + HIT_SLACK_PX, startAngle: row.startAngle,
  }] : []);
  // The grid under the tracks, the ring labels over the arcs (bklit: a RingGrid goes before the Rings, RingLabels after). Their marks
  // read other rows and named scales, so the polar is typed as the arcs' alone.
  const feature = decor.grid !== null || decor.labels !== null ? ringDecor() : undefined;
  const ringMark = feature !== undefined
    ? erase(polar(erase({
        id: "ring",
        inset: RING_INSET_PX,
        marks: [...(decor.grid === null ? [] : feature.gridMarks(decor.grid)), ...arcs, ...(decor.labels === null ? [] : feature.labelMarks(decor.labels.rows, decor.labels.fontSize))],
        radiusRatio: 1,
        scales: { angle: null, radius: null, ...feature.scales(size / 2 - RING_INSET_PX) },
      })))
    : polar({ id: "ring", inset: RING_INSET_PX, marks: arcs, radiusRatio: 1, scales: { angle: null, radius: null } });
  return defineChart({
    focus: createAnnularFocus({
      center: size / 2,
      focusable: (point) => point.markId.startsWith("ring:ring-"),
      hovered: hoverSource.getHovered,
      indexOf: ringIndexOf,
      navigable: (point) => point.markId.endsWith("-track"),
      // bklit hit-tests its live motion-scaled paths, so the hit annulus follows the painted spring value, not the target.
      // Accepted divergence: the test runs on pointer moves only. bklit's browser re-dispatches mouse boundary events while a ring scales, so a pointer
      // still within ~4 px of a ring's inner edge flickers between hovered and unhovered (the 1.03 pop moves the edge past it); ours holds the hover.
      scaleOf: (index, hovered) => liveRingScale(hostRef.current, index, hovered),
      targets,
    }),
    focusRing: false,
    guides: false,
    marks: [ringMark],
    scales: { x: null, y: null },
    theme: { palette: CHART_PALETTE },
    tooltip: false,
  });
};
