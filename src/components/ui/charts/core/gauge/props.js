// The gauge's props with their defaults applied, and the accessible name and description its svg carries. A framework resolves its props
// with `resolveGaugeProps` and hands them to the gauge model (model.ts): the controller does, on every pass (controller.ts).
import { DEFAULT_ACTIVE_FILL_OPACITY, DEFAULT_INACTIVE_FILL_OPACITY, DEFAULT_LINEAR_HEIGHT } from "./fills";

/** The centre / label stat's number format when `formatOptions` is left out. */
const defaultGaugeStatFormat = { maximumFractionDigits: 0, notation: "standard" };

export const resolveGaugeProps = p => ({
  ...p,
  activeFillOpacity: p.activeFillOpacity ?? DEFAULT_ACTIVE_FILL_OPACITY,
  arcStyle: p.arcStyle ?? "notches",
  arcThickness: p.arcThickness ?? 0.035,
  defaultLabel: p.defaultLabel ?? "Total",
  endAngle: p.endAngle ?? 405,
  enterStaggerScale: p.enterStaggerScale ?? 1,
  formatOptions: p.formatOptions ?? defaultGaugeStatFormat,
  inactiveFillOpacity: p.inactiveFillOpacity ?? DEFAULT_INACTIVE_FILL_OPACITY,
  labelAlign: p.labelAlign ?? "start",
  labelPlacement: p.labelPlacement ?? "top",
  linearHeight: p.linearHeight ?? DEFAULT_LINEAR_HEIGHT,
  notchCornerRadius: p.notchCornerRadius ?? 0,
  notchLengthPercent: p.notchLengthPercent ?? 100,
  notchWidthPercent: p.notchWidthPercent ?? 80,
  orientation: p.orientation ?? "arc",
  spacing: p.spacing ?? 25,
  startAngle: p.startAngle ?? 135,
  totalNotches: p.totalNotches ?? 40,
  useGradient: p.useGradient ?? false,
  zoneDisplay: p.zoneDisplay ?? "band"
});

// A gauge has no focusable data: `keyboard: false` makes the native host tabIndex -1 (no tab stop) while the svg stays one
// role="img" that carries the reading: in its label by default, in its description when the caller names it.
const gaugeReading = value => `${Math.round(value)}%`;

/** The svg's accessible name and description for a `value`, the caller's `label` and `description`. */
export const gaugeAria = (value, label, description) => label === undefined ? { ariaDescription: description, ariaLabel: `Gauge: ${gaugeReading(value)}` } : { ariaDescription: description ?? gaugeReading(value), ariaLabel: label };
