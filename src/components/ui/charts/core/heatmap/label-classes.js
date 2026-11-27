// A reader's classes on the heatmap's drawn labels and separator lines: `HeatmapXAxis` / `HeatmapYAxis` `className` on the month and weekday
// labels, `HeatmapSeparator` `labelClassName` on the quarter labels and `className` on each line, where bklit puts them on its own label
// spans and separator groups. The renderer's text and line marks take no class (UPSTREAM-GAPS #36), so the controller adds them to the
// drawn elements after each draw and each commit (a redraw resets an element's `class` to the renderer's); labels paint `currentColor` on
// a `--chart-label` color (styles.css), so a color utility restyles them. Draw-time work only: hover never runs it.
import { CLS, keyIs, keyStarts } from "../renderer-dom";

const TARGETS = [
  ["x", `text${keyStarts("x-tick-label:")}`],
  ["y", `text${keyStarts("y-tick-label:")}`],
  ["separatorLabel", `${CLS.text}${keyIs("heatmap-separator-labels")} > text`],
  ["separatorLine", `${CLS.link}${keyIs("heatmap-separators")} > *`],
];

/** The tokens this layer added to each element, so a changed class drops the old tokens. */
const added = /* @__PURE__ */ new WeakMap();

const tokensOf = value => (value === undefined ? [] : value.split(/\s+/u).filter((token) => token.length > 0));

/** Puts `classes` on the labels and lines drawn in `surface` (and takes earlier ones off). */
export const applyHeatmapLabelClasses = (surface, classes, previous) => {
  for (const [field, selector] of TARGETS) {
    const tokens = tokensOf(classes?.[field]);
    if (tokens.length === 0 && previous?.[field] === undefined) {continue;}
    for (const el of surface.querySelectorAll(selector)) {
      const before = added.get(el);
      if (before !== undefined && before.length > 0) {el.classList.remove(...before);}
      if (tokens.length > 0) {el.classList.add(...tokens);}
      added.set(el, tokens);
    }
  }
};
