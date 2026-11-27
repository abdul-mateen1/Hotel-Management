/** @internal */
export const PROFIT_LOSS_POSITIVE_COLOR = "var(--chart-positive)";
/** @internal */
export const PROFIT_LOSS_NEGATIVE_COLOR = "var(--chart-negative)";
/** @internal */
export const PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK = "Profit/Loss";

/** @internal */
export function profitLossColor(value) {
  return value >= 0 ? PROFIT_LOSS_POSITIVE_COLOR : PROFIT_LOSS_NEGATIVE_COLOR;
}

/** @internal */
export function resolveProfitLossTooltipLabel(label) {
  const trimmed = label.trim();
  return trimmed || PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK;
}

/** @internal */
export const PROFIT_LOSS_LEGEND_ITEMS = [
  { label: "Profit", value: 0, color: PROFIT_LOSS_POSITIVE_COLOR },
  { label: "Loss", value: 0, color: PROFIT_LOSS_NEGATIVE_COLOR }
];

export const LEGEND_ALIGN_CLASSES = {
  start: "bk-justify-start",
  center: "bk-justify-center",
  end: "bk-justify-end",
};
