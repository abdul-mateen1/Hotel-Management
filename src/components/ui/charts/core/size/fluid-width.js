// First width on bklit's chain, then followed by the host's own observer. Pie, ring and heatmap build pixel geometry from the width before mounting
// (annular hit targets and centre in the definition, grow outlines and the centre overlay outside it), so TanStack's host cannot size them
// (pie-chart.tsx buildPieDefinition `targets`, ring-chart.tsx `center`, heatmap/chart.tsx computeMetrics). Rule: TanStack-native host sizing only
// brings a first-layout paint; a measure of our own would be a generic optimisation, so these mount on the ParentSize chain instead.
import { observeParentSize, observeResize } from "./resize";
import { writable } from "../store";

/** Width the pie and ring charts assume until the first measure. */
export const INITIAL_WIDTH_PX = 320;

export const createFluidWidth = (initialWidth, ready, options = {}) => {
  const state = writable({ width: initialWidth, ready, height: 0 });
  const tracksHeight = () => options.height?.() === true;
  return {
    get: state.get,
    subscribe: state.subscribe,
    measure: (host) => observeParentSize(host, (measured, measuredHeight) => {
      state.set({ width: measured > 0 ? measured : state.get().width, ready: true, height: tracksHeight() ? measuredHeight : 0 });
    }),
    follow: (host, epsilon) => {
      if (typeof ResizeObserver === "undefined") { return () => undefined; }
      return observeResize(host, (entry) => {
        const next = entry?.contentRect.width ?? 0;
        const nextHeight = tracksHeight() ? entry?.contentRect.height ?? 0 : 0;
        const current = state.get();
        const widthMoved = Number.isFinite(next) && next > 0 && Math.abs(current.width - next) > epsilon;
        const heightMoved = Number.isFinite(nextHeight) && Math.abs(current.height - nextHeight) > epsilon;
        if (widthMoved || heightMoved) { state.set({ width: widthMoved ? next : current.width, ready: current.ready, height: nextHeight }); }
      });
    },
  };
};
