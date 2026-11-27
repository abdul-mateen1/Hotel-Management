// Hover lives in a focus store (core/hover/focus-store.ts): only this <FocusLayer> leaf subscribes, owning the public `useChart()` context
// and the custom children (an SVG over the plot, in plot-space like bklit's), while the RendererChart never re-renders. Visual emphasis is fixed host-attribute CSS (`hoverStaticCss`).
// UPSTREAM-GAPS #55: the renderer has no slot for user SVG, so custom children paint above the chart marks, not in JSX order.
import { Children, useCallback, useSyncExternalStore } from "react";
import { ChartProvider } from "./chart-context";

/** Subscribe to the focus; only the calling component re-renders. */
function useFocused(store) {
  const nothing = useCallback(() => null, []);
  return useSyncExternalStore(store.subscribe, store.get, nothing);
}

/** Nothing to provide to without custom children: no subscription, so a focus change commits nothing here. */
export function FocusLayer(props) {
  return Children.count(props.children) > 0 ? <FocusProvider {...props} /> : null;
}

const SLOT_STYLE = { position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" };

function FocusProvider(
  {
    store,
    useContextValue,
    children
  }
) {
  const focused = useFocused(store);
  const context = useContextValue(focused);
  return (
    <ChartProvider value={context}>
      <svg aria-hidden="true" data-bkm-slot="" style={SLOT_STYLE}>
        <g transform={`translate(${context.margin.left},${context.margin.top})`}>{children}</g>
      </svg>
    </ChartProvider>
  );
}
