import { pillFadeHalf, syncPillHost } from "../cartesian/date-pill";
import { erase } from "../erased-types";
import { writeFocusHost } from "../host-write";
import { innerSize } from "./pass";

export function createScatterHover(
  {
    host,
    size,
    focus,
    overlay,
    hold
  }
) {
  return {
    focusChange(point, pass) {
      hold(erase(point));
      // SAFETY: focus points carry rows from this chart's data.
      const index = point ? (pass.rowIndex.get(point.datum) ?? -1) : -1;
      const row = index < 0 ? null : (pass.rows.at(index) ?? null);
      const time = row === null ? null : pass.xAccessor(row).getTime();
      focus.set(row === null ? null : { row, index });
      pass.built.noteFocus(point?.markId ?? null);
      overlay.focus(time, row);
      const el = host();
      const pill = pass.built.pillTicks(size.get().width);
      if (el && pill) {
        syncPillHost(el, pill.times, pill.spanMs, pill.plotWidth, time);
      }
      if (el) {
        // The empty-focus rule (pass.ts `ownedCss`) hides the tooltip / focus layers at once when the pointer is in the chart but nothing is focused (bklit unmounts them).
        // A press hides the chrome (core/interaction/touch-focus.ts attachPressGuard) until the next focus, so any non-empty focus lifts it; the dim is keyed on `data-bkm-hover` (SCATTER_HOVER_CSS).
        writeFocusHost(el, { focused: row !== null, hovered: pass.dimOn && row !== null, liftPress: true });
      }
    },
    follow(built, margin) {
      const place = () => {
        const measured = size.get();
        const { innerWidth, innerHeight } = innerSize(measured, margin);
        const [x0, x1] = built.domains.x(measured.width);
        // The pill tick rule (pass.ts `pillCss`) exists when `pillTicks` does.
        const pill = built.pillTicks(measured.width);
        overlay.update(built.overlay, { height: measured.height, innerWidth, innerHeight, xDomain: [x0.getTime(), x1.getTime()], yDomains: built.domains.y }, margin, pill ? pillFadeHalf(pill.reachPx) : null);
      };
      place();
      return size.subscribe(place);
    },
  };
}
