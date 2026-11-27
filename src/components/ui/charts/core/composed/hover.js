import { pillFadeHalf, refreshTickVars, syncPillHost } from "../cartesian/date-pill";
import { HoverOverlay, overlayPlotOf } from "../cartesian/hover-overlay";
import { createCrosshairSlot } from "../cartesian/features";
import { createPlotStore } from "../cartesian/plot-size";
import { writePresence } from "../host-write";
import { createFocusMarks } from "../hover/focus-marks";
import { createFocusStore } from "../hover/focus-store";
import { createHoverHostSync } from "../hover/host-sync";
import { memoCell } from "../memo";
import { withBarGuides } from "./bar-guides";
import { dateValue } from "./narrow";
import { composedStaticCss, rowNodesAt } from "./static-css";

const timesOf = (data, xDataKey) => data.map((row) => dateValue(row[xDataKey]).getTime());

/** `host` and `sheet` are read at each write: the chart's host element and its owned <style> (null while unmounted); `initial` is the first pass. */
export function createComposedHover(dom, initial) {
  // The plot size and domains of the latest draw: bar px widths and the wipe padding are built inside TanStack's draw (`chart({ width, height })`), so no size state exists.
  const plot = createPlotStore();
  const focus = createFocusStore();
  // The hover indicator (crosshair, dots, date pill) is an element we own, appended to the host and moved imperatively.
  const overlay = new HoverOverlay();
  // The ChartCrosshair child's view (core/cartesian/crosshair.ts), once the chart has one.
  const crosshair = createCrosshairSlot();
  const hostSync = createHoverHostSync(dom.host);
  // Read by the drag selection's listeners (interaction/drag-select.ts) at event time.
  const dragGeom = { current: { left: 0, top: 0, innerWidth: 0, innerHeight: 0 } };
  const timesCell = memoCell();
  const marks = createFocusMarks();
  let pass = initial;
  // Row x values (ms) of the latest pass, aligned with its data.
  let times = timesCell([initial.data, initial.xDataKey], () => timesOf(initial.data, initial.xDataKey));
  return {
    plot,
    focus,
    hostSync,
    dragGeom,
    update(next) {
      pass = next;
      times = timesCell([next.data, next.xDataKey], () => timesOf(next.data, next.xDataKey));
    },
    publish: (snapshot) => {
      const { built, size } = snapshot;
      const { uid, data, xDataKey, margin, series, bars, candle, scatters, order } = pass;
      plot.set(snapshot);
      overlay.update(withBarGuides({ built, hasBars: bars.length > 0 || candle !== null, rows: data, xKey: xDataKey }), overlayPlotOf(snapshot), margin, built.pillTicks.active ? pillFadeHalf(built.pillTicks.reachPx) : null);
      if (pass.table) {
        crosshair.update(pass.table, { margin, innerWidth: size.innerWidth, innerHeight: Math.max(0, size.innerHeight), yDomains: built.domains.y });
      }
      const xStart = built.domains.x[0].getTime();
      hostSync.geom.current = { times: built.hover.times, left: margin.left, xStart, xSpan: built.domains.x[1].getTime() - xStart, innerWidth: size.innerWidth, signs: built.hover.plSigns, spans: built.hover.spans };
      dragGeom.current = { left: margin.left, top: margin.top, innerWidth: size.innerWidth, innerHeight: Math.max(0, size.innerHeight) };
      const sheet = dom.sheet();
      if (sheet) {
        const css = composedStaticCss({ uid, built, bars, candle, scatters, order, series });
        if (sheet.textContent !== css) { sheet.textContent = css; }
      }
    },
    focusPoint: (point) => {
      const time = point ? point.xValue.getTime() : null;
      const index = time === null ? -1 : times.indexOf(time);
      focus.set(index < 0 ? null : { row: pass.data[index], index });
      overlay.focus(index < 0 ? null : time, index < 0 ? null : pass.data[index]);
      const host = dom.host();
      const snapshot = plot.get();
      if (host && snapshot) {
        const { built, size } = snapshot;
        const xSpanMs = built.domains.x[1].getTime() - built.domains.x[0].getTime();
        syncPillHost(host, built.pillTicks.times, xSpanMs, size.innerWidth, index < 0 ? null : time);
        hostSync.sync(index < 0 ? null : time);
        writePresence(host, "data-bkm-bi", index >= 0);
        crosshair.snap(index < 0 || time === null || xSpanMs <= 0 ? null : ((time - built.domains.x[0].getTime()) / xSpanMs) * size.innerWidth);
        // The focused row's bars keep their opacity (static-css.ts): marked, so a move restyles two rows of bars, not all of them.
        marks.set(host, index < 0 || (pass.bars.length === 0 && pass.candle === null && pass.scatters.length === 0) ? null : rowNodesAt(index));
      }
    },
    rendered() {
      marks.refresh();
      refreshTickVars(dom.host());
    },
    attach(host) {
      host.append(overlay.root);
      crosshair.attach(host);
      return () => {
        overlay.root.remove();
        crosshair.detach();
      };
    },
  };
}
