import { CHART_PALETTE } from "../palette";

// Role marker: a declarative config carrier, read once by RadarChart and never rendered.
/**
 * Draws one series of the chart as a filled polygon. Render one `RadarArea` per item of `data`, with `index` pointing at that item. It renders nothing by itself outside a `RadarChart`.
 */
export const RadarArea = /* @__PURE__ */ Object.assign(function RadarArea(_props) {
  return null;
}, { displayName: "RadarArea" });

/**
 * Default series colours, applied by index and repeated: `--chart-1` to `--chart-5`. Exported as `defaultRadarColors`.
 */
export const DEFAULT_RADAR_COLORS = /* @__PURE__ */ (() => [...CHART_PALETTE])();

export const radarAreaColor = (a, data) => a.color ?? data.at(a.index)?.color ?? DEFAULT_RADAR_COLORS.at(a.index % DEFAULT_RADAR_COLORS.length) ?? "var(--chart-1)";
