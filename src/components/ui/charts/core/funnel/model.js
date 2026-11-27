import { motion } from "@tanstack/charts/motion";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { defineChart } from "@tanstack/charts/scene";
import { memoCell } from "../memo";
import { enterCssCurve } from "../motion/enter-transition";
import { createFunnelFocus } from "./focus";
import { funnelEntranceVars, funnelHoverVars } from "./host-vars";
import { buildFunnelGradients, createFunnelMark, popExtra, stageColor } from "./marks";

/** The CSS entrances the chart aligns to motion's clock (entrance-origin.ts): the stage grow and the label fade. */
export const FUNNEL_ENTRANCE_ORIGINS = {
  "bkm-funnel-grow": "motion",
  "bkm-funnel-label-in": "frame"
};

// `initial: "always"` replays the entrance on mount; updates (hover pop-out) use the marks' own spring motion.
export const FUNNEL_RENDERER = /* @__PURE__ */ motion({ initial: "always", respectReducedMotion: true, transition: { duration: 200, easing: "ease-out", type: "tween" } });

/** The renderer surface's style. */
export const FUNNEL_SURFACE_STYLE = { overflow: "visible", width: "100%" };

const ASPECT_HORIZONTAL = 2.2;
const ASPECT_VERTICAL = 1 / 1.8;

const resolveGrid = grid => {
  if (grid === false || grid === undefined) {return null;}
  const options = grid === true ? {} : grid;
  const lines = options.lines ?? true;
  const bands = options.bands ?? true;
  return {
    bandColor: options.bandColor ?? "var(--bkm-muted)",
    bands,
    lineColor: options.lineColor ?? "var(--chart-grid)",
    lineOpacity: options.lineOpacity ?? 1,
    lines,
    lineWidth: options.lineWidth ?? 1,
  };
};

/** The funnel's model builder: one per mount, fed on every render. */
export function createFunnelModel() {
  const gridCell = memoCell();
  const definitionCell = memoCell();
  const hoverVarsCell = memoCell();
  const entranceVarsCell = memoCell();
  const curveCell = memoCell();
  const hostStyleCell = memoCell();
  return ({ resolved, idPrefix, hydrating }) => {
    const {
      data, orientation, color, layers, showPercentage, showValues, showLabels, formatPercentage, formatValue, staggerDelay, renderPattern,
      enterTransition, gap, edges, labelLayout, labelOrientation, labelAlign, grid, ariaLabel,
    } = resolved;
    // Pattern defs live in a hidden resource host (url(#id) resolves document-wide). The definition keys on whether a pattern exists, never on the
    // render function's identity, so an inline renderPattern cannot rebuild it.
    const patternPrefix = `${idPrefix}-fp`;
    const hasPattern = renderPattern !== undefined;
    const horizontal = orientation === "horizontal";
    const gridConfig = gridCell([grid], () => resolveGrid(grid));
    const definition = definitionCell(
      [color, data, edges, hydrating, patternPrefix, hasPattern, labelAlign, labelLayout, labelOrientation, formatPercentage, formatValue, gap, gridConfig, horizontal, layers, showLabels, showPercentage, showValues],
      () => {
        const stageAxis = scaleLinear().domain(horizontal ? [0, data.length] : [data.length, 0]);
        const crossAxis = scaleLinear().domain([-0.5, 0.5]);
        return defineChart({
          focus: createFunnelFocus(horizontal),
          focusRing: false,
          gradients: buildFunnelGradients(data, horizontal),
          guides: false,
          margin: { bottom: 0, left: 0, right: 0, top: 0 },
          marks: [createFunnelMark({
            color,
            curved: edges === "curved",
            formatPercentage,
            formatValue,
            gapPx: gap,
            grid: gridConfig,
            horizontal,
            labelAlign,
            labelLayout,
            labelOrientation,
            layers: Math.max(1, layers),
            // Accepted divergence (SSR only): the hydrating render repeats the server's fallback label measurements so the markup matches;
            // the next render measures with canvas, so pills and label baselines can shift by up to ~7px after hydration. Client-only mounts measure from the first frame.
            measureText: !hydrating,
            patternPrefix: hasPattern ? patternPrefix : undefined,
            showLabels,
            showPercentage,
            showValues,
            stages: data,
          })],
          scales: horizontal ? { x: { scale: stageAxis }, y: { scale: crossAxis } } : { x: { scale: crossAxis }, y: { scale: stageAxis } },
        });
      },
    );
    const hoverVars = hoverVarsCell([layers, horizontal], () => funnelHoverVars(Math.max(1, layers), horizontal, popExtra));
    // bklit's stages grow on `useMountProgress(enterTransition)`: a tween (default 1.1 s on the reveal curve) or a spring, here as CSS.
    const curve = curveCell([JSON.stringify(enterTransition ?? null)], () => enterCssCurve(enterTransition));
    const enterDurationSec = curve.durationMs / 1000;
    const entranceVars = entranceVarsCell([curve, horizontal, staggerDelay], () => funnelEntranceVars({ curve, horizontal, staggerDelaySec: staggerDelay }));
    return {
      ariaLabel: ariaLabel ?? "Funnel chart",
      aspect: horizontal ? ASPECT_HORIZONTAL : ASPECT_VERTICAL,
      definition,
      enterDurationSec,
      horizontal,
      hostStyle: hostStyleCell([hoverVars, entranceVars], () => ({ position: "relative", "user-select": "none", width: "100%", ...hoverVars, ...entranceVars })),
      layers: Math.max(1, layers),
      patternPrefix,
    };
  };
}

/** The stages' pattern tiles. bklit paints each stage in its own svg, so a pattern's tile origin is the stage's top-left; here every stage shares the plot's
 * origin, so each stage's pattern is shifted by its stage offset when the resources are rendered. */
export const funnelPatternTiles = (
  {
    data,
    color,
    horizontal,
    aspect,
    gap,
    patternPrefix,
    plotWidth
  }
) => {
  const stagePx = ((horizontal ? plotWidth : plotWidth / aspect) + gap) / Math.max(1, data.length);
  return data.map((stage, index) => {
    const offset = index * stagePx;
    return { color: stageColor(stage, color), dx: horizontal ? offset : 0, dy: horizontal ? 0 : offset, id: `${patternPrefix}-${index}`, key: `${stage.label}-${patternPrefix}` };
  });
};
