"use client";;
// Ring public model: the config carrier (Ring), shared contexts and hooks over core/ring/context.ts, and the child classification.
// bklit-compatible names; RingChart provides the contexts, RingCenter and custom children read them.
import { Children, createContext, isValidElement, memo, useState } from "react";
import { useBridgedCoordinator, useHoverValue, useRequiredContext } from "../kit/polar/hover-context";
import { CARRIER_ENABLE } from "../core/carriers/roles";
import { RING_MISSING, createRingProviderStable, ringContextValue } from "../core/ring/context";
import { enableRingDecor } from "../core/ring/enable-decor";
import { classifyPolarChildren } from "../kit/polar/polar-hover";
import { displayNameOf } from "../kit/read-children";

export { defaultRingColors } from "../core/ring/model";

const RingStableContext = /* @__PURE__ */ createContext(undefined);
const RingHoverCoordinatorContext = /* @__PURE__ */ createContext(undefined);

/**
 * Returns the ring geometry and data without the hovered index. Use it in custom children that should not re-render on hover. Must be used inside a `RingChart`.
 */
const useRingStable = () => useRequiredContext(RingStableContext, RING_MISSING);

const useRingHoverCoordinator = () => useRequiredContext(RingHoverCoordinatorContext, RING_MISSING);

/**
 * Returns the hovered ring index (or `null`) and a setter. Re-renders whenever the hovered ring changes. Must be used inside a `RingChart`.
 */
const useRingHover = () => useHoverValue(useRingHoverCoordinator());

/**
 * Returns the ring geometry and data together with the hovered ring index and its setter. Must be used inside a `RingChart`.
 */
const useRing = () => ringContextValue(useRingStable(), useRingHover());

/**
 * Re-provides ring context to a subtree (custom charts reusing RingCenter and friends).
 * @internal
 */
const RingProvider = (
  {
    children,
    value
  }
) => {
  // Rebuilt only when the ring geometry changes (core/ring/context.ts): the other fields (refs, getters) change identity every render and must not churn consumers.
  const [stableOf] = useState(createRingProviderStable);
  const stable = stableOf(value);
  const coordinator = useBridgedCoordinator(value.hoveredIndex, value.setHoveredIndex);
  return (
    <RingStableContext.Provider value={stable}>
      <RingHoverCoordinatorContext.Provider value={coordinator}>{children}</RingHoverCoordinatorContext.Provider>
    </RingStableContext.Provider>
  );
};

const RingConfig = _props => null;
const RingGridConfig = _props => null;
const RingLabelsConfig = _props => null;

/**
 * A circular grid for a `RingChart` (bklit ring-grid.tsx): spokes across the rings at progress ticks (fractions of each ring's
 * `maxValue`) with tick labels around the outer edge. The chart draws it under the rings and keeps room for its labels (`padding`
 * 32). Enters like the radar grid: the spokes extend outward one after another, then the labels fade in while sliding out from the
 * centre.
 */
// An IIFE, not a bare pure call: a computed key in the call's arguments keeps Bun from dropping an unused one (and its feature with it).
const RingGrid = /* @__PURE__ */ (() => Object.assign(memo(RingGridConfig), { [CARRIER_ENABLE]: enableRingDecor, displayName: "RingGrid" }))();

/**
 * Each ring's label for a `RingChart` (bklit ring-labels.tsx), just before the ring's start and in line with it: beside the start in
 * the open quadrant of a 270° arc, upright along the start edge when the arc starts at 3 or 9 o'clock. Best on partial arcs. A label
 * fades in as its ring starts filling and dims with the rings on hover.
 */
const RingLabels = /* @__PURE__ */ (() => Object.assign(memo(RingLabelsConfig), { [CARRIER_ENABLE]: enableRingDecor, displayName: "RingLabels" }))();
/**
 * Configures one ring of a `RingChart`. Render one per data item as a child of the chart; it draws nothing itself and only supplies per-ring options such as `color`, `lineCap` and `animate`.
 */
const Ring = /* @__PURE__ */ Object.assign(/* @__PURE__ */ memo(RingConfig), { displayName: "Ring" });

/** The props of the children named `name`, each one's feature handed to the core first (core/carriers/roles.ts `CARRIER_ENABLE`). */
const propsOfNamed = (children, name) => Children.toArray(children).flatMap((child) => {
  if (!(isValidElement(child) && displayNameOf(child.type) === name)) {
    return [];
  }
  (child.type)[CARRIER_ENABLE]?.();
  return [child.props];
});

const classifyRingChildren = children => {
  const { centerChildren, configs } = classifyPolarChildren(children, {
    configOf: (child) => (displayNameOf(child.type) === "Ring" && isValidElement(child) ? child.props : undefined),
    isCenter: (child) => displayNameOf(child.type) === "RingCenter",
  });
  return { centerChildren, grids: propsOfNamed(children, "RingGrid"), labels: propsOfNamed(children, "RingLabels"), rings: configs };
};

export { Ring, RingGrid, RingLabels, RingHoverCoordinatorContext, RingProvider, RingStableContext, classifyRingChildren, useRing, useRingHover, useRingHoverCoordinator, useRingStable };
