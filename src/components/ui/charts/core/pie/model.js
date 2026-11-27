// The pie's derived state, from its props and its PieSlice carriers: the d3 arcs, the slice rows, the hover CSS, geometry and springs, the
// definition and the host's style. `createPieModel` holds each value as React's memoised hooks held it (memo.ts), so a value keeps its
// identity until its inputs change and the definition is rebuilt exactly when it was. The controller (controller.ts) calls it on every pass
// (React: every render).
import { pie as d3Pie } from "d3-shape";
import { FADE_OPACITY } from "../design-tokens";
import { memoCell } from "../memo";
import { CHART_PALETTE } from "../palette";
import { buildPieCss, createPieHoverSprings, pieHoverVars } from "../polar/polar-dim";
import { polarBoxStyle, polarHostStyle } from "../polar/layout";
import { scopePaintUrl } from "../resource-ids";
import { pieArcPath } from "./arc";
import { buildPieDefinition } from "./definition";

/** Default distance in pixels a hovered slice moves out, used when `hoverOffset` is not set. */
export const DEFAULT_HOVER_OFFSET = 10;
export const FULL_SWEEP_END_ANGLE = (3 * Math.PI) / 2;
export const MIN_PIE_SIZE_PX = 10;

// 5-entry palette: a 6-cycle would desync after index 5.
/** Default slice colours, applied in order and repeated: `--chart-1` to `--chart-5`. */
export const defaultPieColors = /* @__PURE__ */ (() => [...CHART_PALETTE])();

const pieSliceConfig = (props, idPrefix) => ({
  animate: props.animate !== false,
  color: props.color,
  fill: props.fill === undefined ? undefined : scopePaintUrl(props.fill, idPrefix),
  hoverEffect: props.hoverEffect ?? "translate",
  hoverOffset: props.hoverOffset,
  index: props.index,
  showGlow: props.showGlow === true
});

/** The pie's model: one builder per chart, fed on every input. */
export function createPieModel() {
  const totalCell = memoCell();
  const colorCell = memoCell();
  const fillCell = memoCell();
  const arcsCell = memoCell();
  const configsCell = memoCell();
  const rowsCell = memoCell();
  const growCell = memoCell();
  const cssCell = memoCell();
  const varsCell = memoCell();
  const springsCell = memoCell();
  const definitionCell = memoCell();
  const gradientsCell = memoCell();
  const boxCell = memoCell();
  const hostCell = memoCell();
  return (input) => {
    const { data, fixedSize, size, innerRadius, padAngle, cornerRadius, startAngle, endAngle, hoverOffset, enterTransition, enterStaggerScale, geometryScrubbing, idPrefix, slices } = input;
    // Kept by value: a parent's render hands the chart new carrier props, the same gradients.
    const gradients = gradientsCell([JSON.stringify(input.gradients)], () => input.gradients);
    const totalValue = totalCell([data], () => data.reduce((sum, datum) => sum + datum.value, 0));
    const getColor = colorCell([data], () => index => {
      const custom = data[index]?.color;
      return custom !== undefined && custom !== "" ? custom : defaultPieColors[index % defaultPieColors.length];
    });
    const getFill = fillCell([data, getColor, idPrefix], () => index => {
      const custom = data[index]?.fill;
      return custom !== undefined && custom !== "" ? scopePaintUrl(custom, idPrefix) : getColor(index);
    });
    const arcs = arcsCell([data, startAngle, endAngle, padAngle], () => d3Pie()
      .value((datum) => datum.value)
      .startAngle(startAngle).endAngle(endAngle).padAngle(padAngle).sort(null)(data)
      .map((arc, index) => ({ data: arc.data, endAngle: arc.endAngle, index, padAngle: arc.padAngle, startAngle: arc.startAngle, value: arc.value })));
    // Scrub mode drops every PieSlice override.
    const configByIndex = configsCell([slices, geometryScrubbing, idPrefix], () => new Map(geometryScrubbing ? [] : slices.map((props) => {
      const config = pieSliceConfig(props, idPrefix);
      return [config.index, config];
    })));
    const rows = rowsCell([arcs, configByIndex, getColor, getFill, hoverOffset], () => arcs.map((arc) => {
      const config = configByIndex.get(arc.index);
      const effect = config?.hoverEffect ?? "translate";
      return {
        animate: config?.animate ?? true,
        effect,
        endAngle: arc.endAngle,
        fill: config?.fill !== undefined && config.fill !== "" ? config.fill : getFill(arc.index),
        // bklit pie-slice.tsx: the glow is the slice's `color` (PieSlice's, else its data colour or the palette's), never its fill.
        glow: config?.showGlow === true ? (config.color !== undefined && config.color !== "" ? config.color : getColor(arc.index)) : undefined,
        offset: effect === "none" ? 0 : (config?.hoverOffset ?? hoverOffset),
        padAngle: arc.padAngle,
        sliceIndex: arc.index,
        startAngle: arc.startAngle,
      };
    }));
    // Hover is host attribute + fixed CSS for every effect, so no hover state reaches the definition. Grow is a uniform scale on a pie and a
    // precomputed grown outline on a donut (geometry vars set once on the host).
    const growGeometry = growCell([cornerRadius, hoverOffset, innerRadius, size], () => ({
      isDonut: innerRadius >= 1,
      outerRadius: size / 2 - hoverOffset,
      pathAt: (row, radius) => pieArcPath({ cornerRadius, innerRadius }, radius, row),
    }));
    // `showGlow` (bklit pie-slice.tsx): a drop-shadow of the slice colour on the hovered slice, a host var per glowing slice (polar-dim.ts).
    // bklit puts it in a motion.path `style` framer-motion reads once at the element's mount, so there a slice hovered after the entrance
    // shows none (measured in Chrome); here it shows on every hover, as its docs ("Show glow effect on hover") describe.
    const dimCss = cssCell([arcs.length], () => buildPieCss(FADE_OPACITY, arcs.length));
    const hoverGeometry = varsCell([rows, growGeometry], () => pieHoverVars(rows, growGeometry));
    const hoverSprings = springsCell([rows, growGeometry], () => createPieHoverSprings(rows, growGeometry));
    const definition = definitionCell(
      [rows, innerRadius, cornerRadius, hoverOffset, enterTransition, enterStaggerScale, size, gradients],
      () => buildPieDefinition({ cornerRadius, enterStaggerScale, enterTransition, gradients, hoverOffset, innerRadius, rows, size }),
    );
    const boxStyle = boxCell([fixedSize], () => polarBoxStyle(fixedSize));
    const hostStyle = hostCell([hoverGeometry.vars, boxStyle], () => polarHostStyle(hoverGeometry.vars, boxStyle));
    return {
      arcs, boxStyle, collapsed: size < MIN_PIE_SIZE_PX, definition, dimCss, getColor, getFill,
      grow: hoverGeometry.grow === "" ? undefined : hoverGeometry.grow, hostStyle, hoverSprings, totalValue,
    };
  };
}
