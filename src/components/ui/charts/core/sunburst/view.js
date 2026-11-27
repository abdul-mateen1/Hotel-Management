import { surfaceBox, surfaceHostStyle } from "../surface/surface";

/** The carrier roles the controller reads from its table: React's `parseChildren` (react/sunburst/carriers.ts) files the carriers under them by
 * display name, a port's carriers register under them. `SunburstBreadcrumb` and `SunburstHint` are not carriers: they render, placed by the adapter. */
export const SUNBURST_ROLES = {
 center: "sunburstCenter",
 labels: "sunburstLabels",
 segment: "sunburstSegment"
};

/** The surface box TanStack's RendererChart wrote for `aspectRatio={1}` (no height: the aspect ratio sizes it), in its key order. */
export const SUNBURST_SURFACE_STYLE = /* @__PURE__ */ surfaceHostStyle(/* @__PURE__ */ surfaceBox({ aspectRatio: 1 }));
