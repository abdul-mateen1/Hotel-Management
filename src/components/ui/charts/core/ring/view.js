import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** The host's attributes: the chart's family (the scoped hover and entrance CSS key on it) and shadcn's chart slot. */
export const RING_HOST_ATTRS = { "data-bkm-chart": "ring", "data-slot": "chart" };

/** The surface's host box at `size` px square: RendererChart.js:116-119 with `width` and `height` given (no aspect ratio). */
export const ringSurfaceStyle = size => surfaceHostStyle(surfaceBox({ width: size, height: size }));
