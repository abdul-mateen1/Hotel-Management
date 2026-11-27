import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** The host's attributes: the entrance rules' and the hover rules' scope (entrance.ts, hover-css.ts). */
export const radarHostAttrs = animate => ({
  "data-bkm-enter": animate ? "" : undefined,
  "data-bkm-radar": ""
});

/** RendererChart.js:116-119 at the radar's props (width and height `size`, aspect ratio 1): `size` px square, else the full width, square. */
export const radarSurfaceStyle = size => surfaceHostStyle(surfaceBox({ width: size, height: size, aspectRatio: 1 }));
