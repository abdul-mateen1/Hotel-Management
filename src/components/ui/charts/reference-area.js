"use client";;
import { CHART_ROLE } from "./children";
import { CARRIER_ENABLE } from "./core/carriers/roles";
import { enableOverlays } from "./core/cartesian/enable-overlays";

/**
 * Shades a rectangular band of the plot between data bounds, with optional dashed edge lines and center markers. Place it as a child of a cartesian chart.
 */
const ReferenceArea = /* @__PURE__ */ (() => Object.assign(
  _props => null,
  // The chart hands the core the overlay builders as it reads this child (react/kit/read-children.ts).
  { [CHART_ROLE]: "referenceArea", [CARRIER_ENABLE]: enableOverlays, displayName: "ReferenceArea" },
))();

export { ReferenceArea };
