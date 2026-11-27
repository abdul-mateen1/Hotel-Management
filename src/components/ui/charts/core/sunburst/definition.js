import { defineChart } from "@tanstack/charts/scene";
import { erase } from "../erased-types";
import { cursorHost } from "@tanstack/charts/cursor";
import { polar } from "@tanstack/charts/polar";
import { REVEAL_EASING } from "../motion/easing";
import { layerIdPrefix } from "../layer/svg-layer";
import { scopedResourceId } from "../resource-ids";
import { buildEnterDelays, buildRows, hubScale } from "./arcs";
import { createSunburstFocus } from "./focus";
import { defaultSunburstColors, segmentFillOf, segmentFillOpacityOf, sunburstCssVars } from "./colors";
import { ZOOM_EASING, ZOOM_MS } from "./easing";
import { END_ANGLE, hubMark, isHub, START_ANGLE } from "./hub";
import { labelsOption } from "./labels";
import { sectorAtPoint } from "./push";
import { sectorArc } from "./geometry";
import { nativeSunburst } from "./sunburst-mark";

const EXIT_MS = 320;

const URL_ID = /url\(#([^)]+)\)/gu;

/**
 * Scopes a sector's `url(#id)` paint to the chart: the sector layer writes its fills as they are, so the ids are resolved here as the
 * host renderer resolves its own: a gradient of the definition is drawn by the first layer under that layer's prefix
 * (layer/svg-layer.ts `layerIdPrefix`, TanStack's compositor), a pattern by the framework's defs host under the chart's (resource-ids.ts).
 */
const paintScope = (idPrefix, gradients) => {
  const gradientIds = new Set(gradients.map((gradient) => gradient.id));
  const gradientPrefix = layerIdPrefix(idPrefix, 0);
  return paint => paint.replaceAll(URL_ID, (_match, id) => `url(#${gradientIds.has(id) ? `${gradientPrefix}-${id}` : scopedResourceId(idPrefix, id)})`);
};

export const buildDefinition = input => {
  const { model, focus, segments, hasCenter, centerClass, labels, sweepMs, sweepEase = REVEAL_EASING, enterStaggerScale, feed, sectorRenderer, isIntro, center, controlled, introAt, hoverPop, padding, controller, registry, pushes, trail, scene, noteSource, moving, hoveredId, idPrefix, gradients } = input;
  const { maxDepth, arcs } = model;
  const arcById = new Map(arcs.map((arc) => [arc.id, arc]));
  const fillOf = segmentFillOf(arcById, segments, focus.depth, paintScope(idPrefix, gradients));
  const fillOpacityOf = segmentFillOpacityOf(arcById, segments, focus.depth);
  const enter = buildEnterDelays(arcs, enterStaggerScale);
  const hubFraction = hubScale(focus.depth);
  const hubRadius = radius => (radius / Math.max(1, maxDepth)) * hubFraction;
  // bklit keeps ring thickness tied to the deepest level of the whole tree, so a shallow branch does not stretch to the rim.
  let subtreeRings = 1;
  for (const arc of arcs) {
    if (arc.id.startsWith(`${focus.id} / `)) {
      subtreeRings = Math.max(subtreeRings, arc.depth - focus.depth);
    }
  }
  const ringWidthOf = radius => (radius - hubRadius(radius)) / Math.max(1, maxDepth - focus.depth);
  // bklit's centre disc fill (sunburst-center.tsx:30-33): the background at the root, else the focus's category colour; it switches at once.
  const hubFill = focus.depth === 0 ? sunburstCssVars.background : (defaultSunburstColors[focus.categoryIndex % defaultSunburstColors.length] ?? sunburstCssVars.slice1);

  const sectorMotion = context => {
    // Only the centre disc is native motion now; sectors and labels are tweened by the sector layer (sunburst-layer.ts).
    if (context.phase === "enter") {
      return {
        delay: isIntro() ? (enter.delays.get(context.datum?.id ?? "") ?? 0) : 0,
        transition: { duration: sweepMs, easing: sweepEase, type: "tween" },
      };
    }
    if (context.phase === "exit") {
      return { transition: { duration: EXIT_MS, easing: "ease-out", type: "tween" } };
    }
    return undefined;
  };

  // bklit's hit path is the growing arc (arcPath(base, p, 1) under a scale(p), sunburst-segment.tsx:98-100,111-137), so a sector only
  // takes the pointer once it has grown under it: most of the entrance reads as dead. Here a sector takes it from its first frame on
  // screen (its stagger delay elapsed), hit-tested on its final arc.
  const entered = datum => {
    const start = introAt();
    return !isIntro() || start === null || performance.now() - start >= (enter.delays.get(datum.id) ?? 0);
  };

  const rows = buildRows(model);
  const sectorLabels = labelsOption(labels, arcById);
  const sunburstMark = nativeSunburst(
    rows,
    {
      className: "bk-sb-mark",
      fill: (node) => fillOf(node.id),
      id: "sunburst",
      innerRadius: ({ radius }) => hubRadius(radius),
      outerRadius: ({ radius }) => hubRadius(radius) + ringWidthOf(radius) * subtreeRings,
      nodeId: "id",
      parentId: "parentId",
      rootId: focus.id,
      stroke: sunburstCssVars.ring,
      strokeWidth: 1,
      value: "value",
    },
    {
      arcIndexOf: (node) => arcById.get(node.id)?.arcIndex,
      fillOpacityOf: (node) => fillOpacityOf(node.id),
      depthOf: (node) => arcById.get(node.id)?.depth,
      pushes,
      arcOf: (node, layout) => {
        const arc = arcById.get(node.id);
        if (arc === undefined) {
          return undefined;
        }
        const outer = hubRadius(layout.radius) + ringWidthOf(layout.radius) * subtreeRings;
        // d3 arc angles, as the native sunburst feeds them: the polar layout's own start and end.
        return sectorArc({ endAngle: layout.endAngle, inner: hubRadius(layout.radius), outer, rings: subtreeRings, rootEnd: focus.a1, rootStart: focus.a0, startAngle: layout.startAngle }, arc.a0, arc.a1, arc.depth - focus.depth);
      },
      delayOf: (node) => (isIntro() ? (enter.delays.get(node.id) ?? 0) : 0),
      feed,
      sweepMs,
      sweepEase,
      view: focus.id,
      popOut: hoverPop,
      registry,
      trail,
      labels: sectorLabels,
    },
    sectorRenderer,
  );

  const polarMarks = hasCenter ? [sunburstMark, hubMark(hubRadius, hubFill, centerClass)] : [sunburstMark];
  const motion = context => sectorMotion(erase(context)) ?? { transition: { duration: ZOOM_MS, easing: ZOOM_EASING, type: "tween" } };
  return erase(defineChart({
    // Drilled in, the view's root is not drawn as an arc (the hub disc stands for it), so its point is no keyboard stop.
    focus: createSunburstFocus({
      orderOf: (datum) => {
        if (isHub(datum)) {return focus.depth > 0 ? -1 : undefined;}
        const arc = arcById.get(datum.id);
        // Only the sectors drawn in this view: descendants of the view's root. Arcs elsewhere in the tree keep zero-size points.
        return arc === undefined || !arc.id.startsWith(`${focus.id} / `) ? undefined : arc.arcIndex;
      },
      scene,
      entered,
      exactAt: (x, y) => {
        const at = center();
        const id = at === null ? null : sectorAtPoint(pushes, x - at.x, y - at.y);
        return id === null ? null : (registry.get(id) ?? null);
      },
      // Over the hub, gaps and empty corners a move keeps the last sector hovered; the native chart would drop focus there.
      heldAt: (x, y) => {
        const at = center();
        if (!moving() || at === null || sectorAtPoint(pushes, x - at.x, y - at.y) !== null) {
          return undefined;
        }
        const id = hoveredId();
        return id === null ? null : (registry.get(id) ?? null);
      },
    }),
    // `change` runs before `onSelect` for both pointer and keyboard selects (renderer.ts:830,868).
    selection: { change: (_point, source) => { noteSource(source); }, type: "keyed" },
    focusRing: false,
    gradients: [...gradients],
    keyboard: true,
    margin: 0,
    marks: [
      polar({
        endAngle: END_ANGLE,
        inset: padding,
        marks: polarMarks,
        scales: { angle: null, radius: null },
        startAngle: START_ANGLE,
      }),
    ],
    // Only a controlled hoveredIndex drives focus through the controller; pointer focus is the renderer's own.
    cursor: controlled ? { controller, match: "xy", mode: "focus", use: cursorHost } : undefined,
    motion,
    scales: { x: null, y: null },
  }));
};
