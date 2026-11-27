"use client";;
// React's providers and hooks over the heatmap's context and hover coordinator (core/heatmap/context.ts builds the value and the coordinator).
import { createContext, useCallback, useContext, useMemo } from "react";
import {
  createHeatmapHoverCoordinator,
  leaveHeatmapBoundary,
  resolveHeatmapCoordinator,
} from "../core/heatmap/context";

const HeatmapContext = /* @__PURE__ */ createContext(undefined);

/** Reads the chart's layout, scales and settings. Must be called inside `HeatmapChart`; it throws otherwise. */
const useHeatmap = () => {
  const ctx = useContext(HeatmapContext);
  if (!ctx) {throw new Error("Heatmap.* components must be rendered inside <HeatmapChart>.");}
  return ctx;
};

const HeatmapInteractionContext = /* @__PURE__ */ createContext(null);

const useHeatmapCoordinatorOptional = () => useContext(HeatmapInteractionContext);

const useHeatmapCoordinator = () => {
  const coordinator = useHeatmapCoordinatorOptional();
  if (!coordinator) {
    throw new Error("Heatmap interaction components must be rendered inside <HeatmapInteractionProvider> (HeatmapChart provides one automatically).");
  }
  return coordinator;
};

/**
 * Shares hover state between a `HeatmapChart` and a `HeatmapLegend` rendered outside it, so hovering a legend level dims the cells of that level.
 * `HeatmapChart` provides one on its own when none surrounds it; add this only to link a separate legend.
 */
const HeatmapInteractionProvider = (
  {
    children,
    coordinator
  }
) => {
  const ownCoordinator = useMemo(() => createHeatmapHoverCoordinator(), []);
  const resolved = resolveHeatmapCoordinator(coordinator ?? null, ownCoordinator);
  return <HeatmapInteractionContext.Provider value={resolved}>{children}</HeatmapInteractionContext.Provider>;
};

/**
 * Wrapper element that clears the legend hover when the pointer leaves it. Place it inside `HeatmapInteractionProvider` around the chart and the legend.
 */
// The leave clears only the legend level (core/heatmap/context.ts `leaveHeatmapBoundary`).
const HeatmapInteractionBoundary = (
  {
    children,
    className,
    style
  }
) => {
  const coordinator = useHeatmapCoordinator();
  const handlePointerLeave = useCallback(() => { leaveHeatmapBoundary(coordinator); }, [coordinator]);
  return (
    <div className={className} style={style} onPointerLeave={handlePointerLeave}>
      {children}
    </div>
  );
};

/** @internal */
const HeatmapProvider = (
  {
    children,
    value
  }
) => (<HeatmapContext.Provider value={value}>{children}</HeatmapContext.Provider>);

export {
  HeatmapContext,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapProvider,
  useHeatmap,
  useHeatmapCoordinatorOptional,
};
