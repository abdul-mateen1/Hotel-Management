// What a PieChart adapter renders (core/pie/controller.ts `view`): the host's attributes and style, the owned <style> and, while the chart is
// drawn, the surface's box, as plain data and markup trees. Hover never changes it: `data-hover` and the springs are host writes (polar/hover.ts).
import { el } from "../markup/node";
import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** The PieSlice carriers' role in the chart's table (React reads the PieSlice elements, a port registers each PieSlice under it). */
export const PIE_SLICE_ROLE = "pieSlice";

/** The host's attributes: the pie's CSS scope, the slices whose grown donut outline the CSS swaps in, the chart slot. */
export const pieHostAttrs = grow => ({
  "data-bkm-chart": "pie",
  "data-bkm-grow": grow,
  "data-slot": "chart"
});

/** The owned `<style>` holding `css`. */
export const pieOwnedStyle = css => el("style", {}, [css]);

/** RendererChart.js:116-119 for a chart `size` px square: React's host box for the `width` and `height` the pie hands it. */
export const pieSurfaceStyle = size => surfaceHostStyle(surfaceBox({ width: size, height: size }));
