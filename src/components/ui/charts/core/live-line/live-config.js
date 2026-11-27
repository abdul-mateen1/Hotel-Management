// The live chart's configuration from its props and carriers (`LiveLine`, `LiveXAxis`, `LiveYAxis`, `ChartTooltip`, `Grid`), the ink a
// frame's momentum picks, and the roll's host attributes liveline.css keys on. Pure: the controller (controller.ts) calls
// them on every pass.
import { propsFor } from "../carriers/table";
import { defaultFormatTime, defaultFormatValue } from "./live-format";

/** bklit's live chart margin (each side a prop's `margin` leaves out). */
export const LIVE_DEFAULT_MARGIN = { top: 24, right: 16, bottom: 32, left: 16 };
/** bklit's `lerpSpeed` default. */
export const LIVE_LERP_SPEED = 0.08;

/** The first carrier of each role in `table`, and the chart's resolved keys, formats and axis side. */
export function liveCarriers(table, dataKey) {
  const line = propsFor(table, "liveLine").at(0);
  const xAxis = propsFor(table, "liveXAxis").at(0);
  const yAxis = propsFor(table, "liveYAxis").at(0);
  const tooltipCfg = propsFor(table, "tooltip").at(0);
  const grid = propsFor(table, "grid").at(0);
  return {
    line,
    xAxis,
    yAxis,
    tooltipCfg,
    grid,
    key: line?.dataKey ?? dataKey,
    formatValue: line?.formatValue ?? defaultFormatValue,
    formatTime: xAxis?.formatTime ?? defaultFormatTime,
    tooltipEnabled: tooltipCfg !== undefined,
    rightAxis: yAxis?.position === "right",
    minGap: yAxis?.minGap ?? 36,
  };
}

/** The line's stroke (by momentum when `momentumColors` is set) and the live dot's color for `frame`. */
export function liveInk(frame, line) {
  const stroke = line?.stroke ?? "var(--chart-line-primary)";
  const momentumStroke = frame && line?.momentumColors ? line.momentumColors[frame.momentum] : stroke;
  const dotPalette = line?.momentumColors ?? { up: "var(--chart-1)", down: "var(--chart-5)", flat: stroke };
  const dotColor = frame ? dotPalette[frame.momentum] : stroke;
  return { momentumStroke, dotColor };
}

/** The roll's host attributes (liveline.css): rolling past the seed frame, the tick's parity (restarts its animations), and a jump tick's. */
export function liveHostAttributes(frame) {
  return {
    "data-bkm-rolling": frame?.seed === true ? undefined : "",
    "data-bkm-jump": frame?.jump === true && !frame.seed ? String(frame.parity) : undefined,
    "data-bkm-roll": frame && !frame.seed ? String(frame.parity) : undefined,
  };
}
