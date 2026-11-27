// The radar's public context (`useRadar()`, `useRadarStable()`, `useRadarHover()`; bklit exports these hooks publicly) as plain values: the
// geometry and data a reader's children read, and the hover over the chart's store (hover.ts). RadarChart and RadarProvider provide it (React:
// react/radar/context.tsx). Each builder holds its value as React's memoised hooks did, so it keeps its identity until a field changes.
import { memoCell } from "../memo";
import { TAU } from "../polar/tau";
import { DEFAULT_RADAR_COLORS } from "./area";
import { RADAR_VALUE_MAX } from "./rows";

export const RADAR_STABLE_MISSING = "useRadarStable must be used within a RadarProvider. Make sure your component is wrapped in <RadarChart>.";
export const RADAR_HOVER_MISSING = "useRadarHover must be used within a RadarProvider. Make sure your component is wrapped in <RadarChart>.";

/** @internal */
export const radarCssVars = {
  area1: "var(--chart-1)",
  area2: "var(--chart-2)",
  area3: "var(--chart-3)",
  area4: "var(--chart-4)",
  area5: "var(--chart-5)",
  background: "var(--chart-background)",
  border: "var(--bkm-border)",
  foreground: "var(--chart-foreground)",
  foregroundMuted: "var(--chart-foreground-muted)",
  grid: "var(--chart-grid)",
  label: "var(--chart-label, oklch(0.65 0.01 260))",
};

/** RadarChart's context value: one builder per chart, fed on every input. */
export function createRadarContext() {
  const cell = memoCell();
  return (input) => {
    const { animate, data, enterDurationMs, levels, margin, metrics, motionReplayKey, setHoveredIndex, size, staggerScale } = input;
    return cell([animate, data, enterDurationMs, levels, margin, metrics, motionReplayKey, setHoveredIndex, size, staggerScale], () => {
      const px = size ?? 0;
      const radius = Math.max(0, (px - margin * 2) / 2);
      const step = TAU / Math.max(1, metrics.length);
      const getAngle = i => i * step - Math.PI / 2;
      const yScale = v => (v / RADAR_VALUE_MAX) * radius;
      return {
        animate, data: [...data], enterDurationMs, getAngle,
        getColor: i => data.at(i)?.color ?? DEFAULT_RADAR_COLORS.at(i % DEFAULT_RADAR_COLORS.length) ?? "var(--chart-1)",
        getPointPosition: (i, v) => ({
          x: yScale(v) * Math.cos(getAngle(i)),
          y: yScale(v) * Math.sin(getAngle(i))
        }),
        levels, metrics: [...metrics], motionReplayKey, radius, setHoveredIndex, size: px, staggerScale, yScale,
      };
    });
  };
}

/** RadarProvider's two values from RadarChart's: the stable half, rebuilt only when the geometry changes (data, metrics, size, radius, levels,
 * entrance), and the hover handle, which only holds the store, so a hover never re-renders the provider or anything it wraps. */
export function createRadarProviderValue() {
  const stableCell = memoCell();
  const hoverCell = memoCell();
  return (value, source) => {
    const { setHoveredIndex, ...stable } = value;
    return {
      hover: hoverCell([setHoveredIndex, source], () => ({ setHoveredIndex, source })),
      stable: stableCell([value.data, value.metrics, value.size, value.radius, value.levels, value.animate, value.enterDurationMs, value.staggerScale, value.motionReplayKey], () => stable),
    };
  };
}

/** `useRadarHover()`'s value: the hovered series and the setter. */
export const radarHoverValue = (hoveredIndex, setHoveredIndex) => ({
  hoveredIndex,
  setHoveredIndex
});

/** `useRadar()`'s value: the stable half with the hover's. */
export const radarContextValue = (stable, hover) => ({
  ...stable,
  ...hover
});
