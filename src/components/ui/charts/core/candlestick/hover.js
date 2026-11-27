import { refreshTickVars, syncPillHost } from "../cartesian/date-pill";
import { HoverOverlay } from "../cartesian/hover-overlay";
import { toDate } from "../cartesian/series";
import { writeFocusHost } from "../host-write";
import { createFocusMarks } from "../hover/focus-marks";
import { createFocusStore } from "../hover/focus-store";
import { candleRectsAt } from "./definition";

/** The hover of the chart on `host` (read at each report); `hold` is its keyboard focus hold (core/interaction/keyboard-hold.ts). */
export function createCandlestickHover(host, hold) {
  const focus = createFocusStore();
  const overlay = new HoverOverlay();
  const marks = createFocusMarks();
  return {
    focus,
    attach(el) {
      el.append(overlay.root);
      return () => { overlay.root.remove(); };
    },
    place({ model, plot, margin, pillFade }) {
      overlay.update(model, plot, margin, pillFade);
    },
    focusChange(point, { rows, rowIndex, xDataKey, pillTicks, innerWidth, fadeOn }) {
      hold(point);
      const index = point ? (rowIndex.get(point.datum) ?? point.datumIndex ?? -1) : -1;
      const row = rows[index];
      focus.set(index < 0 ? null : { row, index });
      overlay.focus(index < 0 ? null : toDate(row?.[xDataKey]).getTime(), index < 0 || row === undefined ? null : row);
      // The dim is static CSS keyed on the host's `data-bkm-hover`; the focused candle's rects (every key ends `:<time>`) carry the mark that keeps them lit.
      const el = host();
      if (el) {
        const time = index < 0 ? null : toDate(row?.[xDataKey]).getTime();
        syncPillHost(el, pillTicks.times, pillTicks.spanMs, innerWidth, time);
        // A move inside one candle re-emits the same focus: the attributes and marks are written only when they change.
        writeFocusHost(el, { focused: index >= 0, hovered: point !== null && index >= 0 && fadeOn });
        marks.set(el, time === null || !Number.isFinite(time) ? null : candleRectsAt(time));
      }
    },
    rendered() {
      marks.refresh();
      // The render dropped the x tick labels' fade inputs (date-pill.ts `writeTickVar`).
      refreshTickVars(host());
    },
  };
}
