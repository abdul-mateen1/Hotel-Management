// `ChartExportButton`, framework-free: its element's attributes, its icon (a markup tree each framework's renderer draws), its default
// label and what a click does. A click exports what the button's `exporter` is bound to, or, without one, the chart nearest the button
// (its card's content, exporter.ts `findChartExportTarget`), at rest, and saves the file; the button is `aria-busy` meanwhile and is
// never part of the file (`data-bkm-export-skip`). Its look is base.css' `.bkm-export` (an outline button in the theme's tokens).
import { el } from "../markup/node";
import { downloadChart, findChartExportTarget } from "./exporter";

/** The button's class (base.css). */
export const EXPORT_BUTTON_CLASS = "bkm-export";

/** The button's own attributes: a plain button, outside every export, named for what it saves. */
export const exportButtonAttrs = (format, labelled) => ({
  type: "button",
  "data-slot": "chart-export-button",
  "data-bkm-export-skip": "",
  ...(labelled ? {} : { "aria-label": `Download ${format.toUpperCase()}` })
});

/** The default label beside the icon: the format. */
export const exportButtonText = format => format.toUpperCase();

/** A download arrow over a tray, drawn in the button's text colour. */
export const EXPORT_ICON = el(
  "svg",
  {
    "aria-hidden": "true",
    fill: "none",
    height: 16,
    stroke: "currentColor",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "stroke-width": 2,
    viewBox: "0 0 24 24",
    width: 16,
  },
  [el("path", { d: "M12 4v11" }), el("path", { d: "m7 10 5 5 5-5" }), el("path", { d: "M5 20h14" })],
);

/** A click on `button`: exports and saves, `aria-busy` while it does. Rejects when nothing can be exported (no chart around, no size). */
export async function runExportButton(button, options) {
  const target = options.exporter?.element() ?? findChartExportTarget(button);
  if (target === null) {
    throw new Error("ChartExportButton: no chart to export (place it in the chart's card, or pass an `exporter` bound to one).");
  }
  if (button.getAttribute("aria-busy") === "true") {
    return;
  }
  button.setAttribute("aria-busy", "true");
  try {
    const { exporter: _exporter, filename, ...download } = options;
    await downloadChart(target, filename, download);
  } finally {
    button.removeAttribute("aria-busy");
  }
}
