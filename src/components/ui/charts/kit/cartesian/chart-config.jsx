"use client";;
// bklit's chart config + static-preview contexts: plain React contexts whose spring numbers composed children can read (bklit drove motion/react with them);
// the native charts animate with `motion()` tweens and do not consume the springs.
import { createContext, useContext, useMemo } from "react";
import { DEFAULT_CHART_CONFIG } from "../../core/cartesian/chart-config";

const ChartConfigContext = /* @__PURE__ */ createContext(null);

/** Provides spring settings to the charts below it. Values you leave out keep their defaults. */
export function ChartConfigProvider(
  {
    value,
    children
  }
) {
  const merged = useMemo(() => ({ ...DEFAULT_CHART_CONFIG, ...value }), [value]);
  return <ChartConfigContext.Provider value={merged}>{children}</ChartConfigContext.Provider>;
}

/** Returns the spring settings from the nearest `ChartConfigProvider`, or the defaults when there is none. */
export function useChartConfig() {
  return useContext(ChartConfigContext) ?? DEFAULT_CHART_CONFIG;
}

const StaticChartPreviewContext = /* @__PURE__ */ createContext(false);

/**
 * Disables the entrance animation for static docs previews.
 * @internal
 */
export function StaticChartPreviewProvider(
  {
    children
  }
) {
  return <StaticChartPreviewContext.Provider value>{children}</StaticChartPreviewContext.Provider>;
}

/** @internal */
export function useStaticChartPreview() {
  return useContext(StaticChartPreviewContext);
}
