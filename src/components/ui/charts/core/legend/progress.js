/** The span Base UI's root ends with (`visuallyHidden`, @base-ui/utils/visuallyHidden.mjs), as React writes its style. */
export const PROGRESS_HIDDEN_STYLE = {
  "clip-path": "inset(50%)",
  overflow: "hidden",
  "white-space": "nowrap",
  border: 0,
  padding: 0,
  width: "1px",
  height: "1px",
  margin: 0,
  position: "fixed",
  top: 0,
  left: 0,
};

/** The hidden span's text. */
export const PROGRESS_HIDDEN_TEXT = "x";

const MIN = 0;
const DEFAULT_MAX = 100;
const PERCENT = 100;

let percentFormat;

// Base UI's `formatNumber(percentage / 100, undefined, { style: "percent" })`: the runtime's locale, made on first use.
const formatPercent = fraction => {
  percentFormat ??= new Intl.NumberFormat(undefined, { style: "percent" });
  return percentFormat.format(fraction);
};

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

/** The parts of a progress bar at `value` of `max` (Base UI's defaults: `min` 0, `max` 100), with Base UI's arithmetic, NaN included. */
export const progressParts = (value, max = DEFAULT_MAX) => {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return {
      status: "indeterminate",
      stateAttr: "data-indeterminate",
      aria: { "aria-valuemax": max, "aria-valuemin": MIN, "aria-valuenow": undefined, "aria-valuetext": "indeterminate progress", role: "progressbar" },
      indicatorStyle: {},
    };
  }
  const raw = ((value - MIN) * PERCENT) / (max - MIN);
  const percentage = clamp(Number.isNaN(raw) ? 0 : raw, 0, PERCENT);
  const clamped = clamp(value, MIN, max);
  const status = clamped === max ? "complete" : "progressing";
  return {
    status,
    stateAttr: `data-${status}`,
    aria: { "aria-valuemax": max, "aria-valuemin": MIN, "aria-valuenow": clamped, "aria-valuetext": formatPercent(percentage / PERCENT), role: "progressbar" },
    indicatorStyle: { "inset-inline-start": 0, height: "inherit", width: `${percentage}%` },
  };
};
