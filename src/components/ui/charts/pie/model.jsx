"use client";;
// Pie public model: the config carrier (PieSlice), shared contexts and hooks over core/pie/context.ts.
// bklit-compatible names; PieChart provides the contexts, PieCenter and custom children read them.
import { createContext, memo, useState } from "react";
import { useBridgedCoordinator, useHoverValue, useRequiredContext } from "../kit/polar/hover-context";
import { PIE_MISSING, createPieProviderStable, pieContextValue } from "../core/pie/context";

export { defaultPieColors } from "../core/pie/model";

const PieSliceCarrier = _props => null;
/**
 * Configures one slice of a `PieChart`. Render one per data item as a child of the chart; it draws nothing itself and only supplies per-slice options such as `hoverEffect`, `fill` and `animate`.
 */
const PieSlice = /* @__PURE__ */ Object.assign(/* @__PURE__ */ memo(PieSliceCarrier), { displayName: "PieSlice" });

const PieStableContext = /* @__PURE__ */ createContext(null);
const PieHoverCoordinatorContext = /* @__PURE__ */ createContext(null);

/**
 * Returns the pie geometry and data without the hovered index. Use it in custom children that should not re-render on hover. Must be used inside a `PieChart`.
 */
const usePieStable = () => useRequiredContext(PieStableContext, PIE_MISSING);

const usePieHoverCoordinator = () => useRequiredContext(PieHoverCoordinatorContext, PIE_MISSING);

/**
 * Returns the hovered slice index (or `null`) and a setter. Re-renders whenever the hovered slice changes. Must be used inside a `PieChart`.
 */
const usePieHover = () => useHoverValue(usePieHoverCoordinator());

/**
 * Returns the pie geometry and data together with the hovered slice index and its setter. Must be used inside a `PieChart`.
 */
const usePie = () => pieContextValue(usePieStable(), usePieHover());

/**
 * Re-provides pie context to a subtree (custom charts reusing PieCenter and friends).
 * @internal
 */
const PieProvider = (
 {
  children,
  value
 }
) => {
  const [stableOf] = useState(createPieProviderStable);
  const stable = stableOf(value);
  const coordinator = useBridgedCoordinator(value.hoveredIndex, value.setHoveredIndex);
  return (
    <PieStableContext.Provider value={stable}>
      <PieHoverCoordinatorContext.Provider value={coordinator}>{children}</PieHoverCoordinatorContext.Provider>
    </PieStableContext.Provider>
  );
};

export { PieHoverCoordinatorContext, PieProvider, PieSlice, PieStableContext, usePie, usePieHover, usePieHoverCoordinator, usePieStable };
