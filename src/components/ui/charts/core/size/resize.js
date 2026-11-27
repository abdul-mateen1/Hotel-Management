// The kit's ResizeObserver wiring: `observeResize` for owners with their own timing, `observeParentSize` for bklit's ParentSize chain (@visx/responsive 4.0.1-alpha.0
// useParentSize.js:37-63: observer -> rAF -> debounce, `leading: true`) of pie, ring, heatmap and live-line, `afterFrames` for its mount hops, `createResizeBox` for a
// rounded content box as a store.
import { writable } from "../store";

/** Observes `el`; `onEntry` gets the latest entry of each delivery. Returns the disconnect. */
export const observeResize = (el, onEntry) => {
  const observer = new ResizeObserver((entries) => { onEntry(entries.at(-1)); });
  observer.observe(el);
  return () => { observer.disconnect(); };
};

// bklit mounts pie, ring, heatmap and live-line under `<ParentSize>` (leading first call, no debounce on it): e.g. heatmap/heatmap-chart.tsx:685.
/** First ResizeObserver delivery for `host`, then one frame, then `onSize(width, height)`. Returns the cleanup. */
export const observeParentSize = (host, onSize) => {
  let frame = 0;
  const observer = new ResizeObserver((entries) => {
    const rect = entries.at(-1)?.contentRect;
    const width = rect?.width ?? 0;
    const height = rect?.height ?? 0;
    observer.disconnect();
    // The frame hop of visx ParentSize: its ResizeObserver callback commits through rAF (useParentSize.js:44-58).
    frame = requestAnimationFrame(() => { onSize(width, height); });
  });
  observer.observe(host);
  return () => { cancelAnimationFrame(frame); observer.disconnect(); };
};

/** Runs `run` after `frames` animation frames. Returns the cancel. */
export const afterFrames = (frames, run) => {
  let id = 0;
  // One rAF per hop of the mount chain bklit's ParentSize makes (useParentSize.js:44-58); no tuned ms value.
  const step = left => { id = requestAnimationFrame(() => { if (left > 1) { step(left - 1); } else { run(); } }); };
  step(frames);
  return () => { cancelAnimationFrame(id); };
};

export const createResizeBox = initial => {
  const box = writable(
    { width: initial?.width ?? 0, height: initial?.height ?? 0, observed: false }
  );
  const apply = (width, height) => {
    const prev = box.get();
    if (prev.width !== width || prev.height !== height) { box.set({ width, height, observed: true }); }
  };
  return {
    get: box.get,
    subscribe: box.subscribe,
    measure: (el) => {
      const rect = el.getBoundingClientRect();
      apply(Math.round(rect.width), Math.round(rect.height));
    },
    observe: (el) => observeResize(el, (entry) => { apply(Math.round(entry?.contentRect.width ?? 0), Math.round(entry?.contentRect.height ?? 0)); }),
  };
};
