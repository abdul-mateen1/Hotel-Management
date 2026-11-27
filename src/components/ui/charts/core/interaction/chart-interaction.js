import { axisId } from "../cartesian/series";

export function createChartHoverStore() {
  const listeners = new Set();
  let snapshot = { tooltipData: null, selection: null };
  const emit = next => {
    snapshot = next;
    for (const listener of listeners) {
      listener();
    }
  };
  const store = {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setTooltipData(next) {
      if (next !== snapshot.tooltipData) {
        emit({ ...snapshot, tooltipData: next });
      }
    },
    setSelection(next) {
      if (next !== snapshot.selection) {
        emit({ ...snapshot, selection: next });
      }
    },
    clearSelection: () => {
      store.setSelection(null);
    },
  };
  return store;
}

/** Pixel y per line key, plus band edge keys (line keys win on a shared key). */
function yPositionsOf(d, p) {
  const out = {};
  const place = (key, id) => {
    const value = d[key];
    if (typeof value === "number") {
      out[key] = (p.yScales[axisId(id)] ?? p.yScale)(value) ?? 0;
    }
  };
  for (const band of p.bands ?? []) {
    if (band.showInTooltip) {
      place(band.upperKey, band.yAxisId);
      place(band.lowerKey, band.yAxisId);
    }
  }
  for (const line of p.lines) {
    place(line.dataKey, line.yAxisId);
  }
  return out;
}

/** The nearer of the two rows around plot x `px` (bklit: the lower one on a tie). */
function nearestIndex(px, p) {
  const x0 = p.xScale.invert(px);
  const index = p.bisectDate(p.data, x0, 1);
  const d0 = p.data[index - 1];
  const d1 = p.data[index];
  if (!d0) {
    return -1;
  }
  if (d1 && x0.getTime() - p.xAccessor(d0).getTime() > p.xAccessor(d1).getTime() - x0.getTime()) {
    return index;
  }
  return index - 1;
}

/** Plot x of an event (or of its `touch`-th touch) in the svg's user space, the margin taken off (bklit getChartX + visx localPoint). */
function chartX(event, margin, touch) {
  const point = touch === undefined ? event : event.touches?.[touch];
  if (point?.clientX === undefined || point.clientY === undefined) {
    return null;
  }
  const target = event.currentTarget;
  const svg = target instanceof SVGSVGElement ? target : target instanceof SVGElement ? target.ownerSVGElement : null;
  const ctm = svg?.getScreenCTM();
  if (svg && ctm) {
    const local = new DOMPoint(point.clientX, point.clientY).matrixTransform(ctm.inverse());
    return local.x - margin.left;
  }
  if (target instanceof Element) {
    return point.clientX - target.getBoundingClientRect().left - margin.left;
  }
  return null;
}

/** The handlers and store of one custom chart; `params` is read at every event, so the caller hands the latest each render. */
export function createChartInteraction(params) {
  const hoverStore = createChartHoverStore();
  let dragging = false;
  let dragStart = 0;
  let lastX = null;
  let lastKey = null;
  let pending = null;
  let frame = 0;

  const flush = () => {
    frame = 0;
    if (pending && pending.key !== lastKey) {
      lastKey = pending.key;
      hoverStore.setTooltipData(pending.tooltip);
    }
    pending = null;
  };
  const schedule = (tooltip, key = `${tooltip.index}:${Math.round(tooltip.x)}`) => {
    pending = { tooltip, key };
    if (key === lastKey || frame !== 0) {
      return;
    }
    frame = requestAnimationFrame(flush);
  };
  const clear = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    pending = null;
    lastKey = null;
    hoverStore.setTooltipData(null);
  };
  const tooltipAt = px => {
    const p = params();
    const index = nearestIndex(px, p);
    const d = p.data[index];
    if (!d) {
      return null;
    }
    return { point: d, index, x: p.xScale(p.xAccessor(d)) ?? 0, yPositions: yPositionsOf(d, p) };
  };
  const select = (a, b) => {
    const p = params();
    const startX = Math.min(a, b);
    const endX = Math.max(a, b);
    hoverStore.setSelection({ startX, endX, startIndex: Math.max(0, nearestIndex(startX, p)), endIndex: Math.max(0, nearestIndex(endX, p)), active: true });
  };
  const hover = px => {
    lastX = px;
    const tooltip = tooltipAt(px);
    if (tooltip) {
      schedule(tooltip);
    }
  };
  const live = run => {
    if (params().canInteract) {
      run();
    }
  };

  const handlers = {
    mousemove: (event) => live(() => {
      const x = chartX(event, params().margin);
      if (x === null) {
        return;
      }
      if (dragging) {
        select(dragStart, x);
        return;
      }
      hover(x);
    }),
    mouseleave: () => live(() => {
      lastX = null;
      clear();
      dragging = false;
      hoverStore.setSelection(null);
    }),
    mousedown: (event) => live(() => {
      const x = chartX(event, params().margin);
      if (x === null) {
        return;
      }
      // No native text selection across the page while dragging.
      event.preventDefault();
      dragging = true;
      dragStart = x;
      clear();
      hoverStore.setSelection(null);
    }),
    mouseup: () => live(() => {
      dragging = false;
      hoverStore.setSelection(null);
    }),
    touchstart: (event) => live(() => {
      const count = event.touches?.length ?? 0;
      if (count === 1) {
        event.preventDefault();
        const x = chartX(event, params().margin, 0);
        if (x !== null) {
          hover(x);
        }
      } else if (count === 2) {
        event.preventDefault();
        lastKey = null;
        clear();
        const a = chartX(event, params().margin, 0);
        const b = chartX(event, params().margin, 1);
        if (a !== null && b !== null) {
          select(a, b);
        }
      }
    }),
    touchmove: (event) => live(() => {
      const count = event.touches?.length ?? 0;
      if (count === 1) {
        event.preventDefault();
        const x = chartX(event, params().margin, 0);
        if (x !== null) {
          hover(x);
        }
      } else if (count === 2) {
        event.preventDefault();
        const a = chartX(event, params().margin, 0);
        const b = chartX(event, params().margin, 1);
        if (a !== null && b !== null) {
          select(a, b);
        }
      }
    }),
    touchend: () => live(() => {
      clear();
      hoverStore.setSelection(null);
    }),
  };

  return {
    hoverStore,
    handlers,
    style: () => ({ cursor: params().canInteract ? "crosshair" : "default", "touch-action": "none" }),
    reanchor() {
      if (!params().canInteract || lastX === null) {
        return;
      }
      const tooltip = tooltipAt(lastX);
      if (tooltip) {
        schedule(tooltip, `${tooltip.index}:${Math.round(tooltip.x)}`);
      } else {
        clear();
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
