// The bar chart's host plumbing, outside any framework: the hover indicator it owns (rule, dots, date pill: core/cartesian/hover-overlay.ts),
// the plot rect each draw publishes (hover and the focus strategy read it without measuring the host), and the focused category mirrored onto
// the host (`data-bkm-on`, `data-hover`, `--bkm-bfx`), so hovering never re-renders or rebuilds the chart. The controller (controller.ts) calls
// `mount` at attach, `draw` from the renderer's `onRender`, `follow` in its passive work, `barFocusedRow` from `onFocusChange`.
import { scaleBand } from "d3-scale";
import { HoverOverlay } from "../cartesian/hover-overlay";
import { clearAttribute, clearVar, raiseAttribute, writeHoverIndex, writeVar } from "../host-write";
import { FOCUS_X_VAR, MAX_INDEX } from "./hover";

const HOVER_ON_ATTR = "data-bkm-on";

export function createBarHost() {
  const overlay = new HoverOverlay();
  let plotRect = { left: 0, top: 0, width: 0, height: 0 };
  let placed = { key: "", model: null };
  return {
    plot: () => plotRect,
    mount(host) {
      host?.append(overlay.root);
      return () => { overlay.root.remove(); };
    },
    draw(chart, built, margin, horizontal) {
      plotRect = { left: chart.x, top: chart.y, width: chart.width, height: chart.height };
      const key = `${chart.x},${chart.y},${chart.width},${chart.height}`;
      if (placed.model !== built.overlay || placed.key !== key) {
        placed = { key, model: built.overlay };
        const value = built.valueDomain;
        overlay.update(
          built.overlay,
          { height: chart.y + chart.height + margin.bottom, innerWidth: chart.width, innerHeight: chart.height, xDomain: [0, 1], yDomains: horizontal ? {} : { y: value } },
          margin,
          // No bar rule reads the pill's live x: the tick fade keys on the focused band (`FOCUS_X_VAR`).
          null,
        );
      }
    },
    follow(host, focus, { horizontal, categories, barGap, left }) {
      // Pointer moves inside one category re-emit the same focus: nothing to write then, so a crossing is the only style invalidation.
      // `data-hover` alone selects the dim, the tick label and the pill's tick (positions are looked up in the stylesheet).
      let applied = Number.NaN;
      const apply = () => {
        const f = focus.get();
        const index = f === null ? -1 : f.index;
        if (index === applied) { return; }
        applied = index;
        if (f === null) {
          clearAttribute(host, HOVER_ON_ATTR);
          overlay.focus(null, null);
          writeHoverIndex(host, null);
          clearVar(host, FOCUS_X_VAR);
          return;
        }
        overlay.focus(index, f.row);
        if (!host.hasAttribute(HOVER_ON_ATTR)) {
          raiseAttribute(host, HOVER_ON_ATTR);
        }
        writeHoverIndex(host, index >= MAX_INDEX ? null : index);
        if (horizontal) { clearVar(host, FOCUS_X_VAR); }
        else {
          const band = scaleBand().domain(categories).range([0, plotRect.width]).padding(barGap);
          writeVar(host, FOCUS_X_VAR, ((band(categories[index] ?? "") ?? 0) + band.bandwidth() / 2 + left).toFixed(2));
        }
      };
      apply();
      return focus.subscribe(apply);
    },
  };
}

/** The row a native focus change focuses, null for none. */
export const barFocusedRow = point => {
  // SAFETY: every datum of this chart is a BarDatum ({ index, source }), set by buildBarData.
  const datum = point?.datum;
  return datum ? { row: datum.source, index: datum.index } : null;
};
