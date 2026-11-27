import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** Container-owned height: the host follows the wrapper's CSS content height (TanStack renderer.ts observesContainerHeight, responsive-charts.md). */
const FILL_HOST_STYLE = { height: "100%" };

/** The surface's host box: the renderer's own (`surfaceBox`), its height the host's when `fillHeight` (the reader's `aspectRatio: "unset"`). */
export const barSurfaceStyle = (aspectRatio, fillHeight) => surfaceHostStyle(surfaceBox({ aspectRatio }), fillHeight ? FILL_HOST_STYLE : undefined);
