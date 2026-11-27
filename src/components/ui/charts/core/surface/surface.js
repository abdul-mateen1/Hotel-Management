// The chart surface as TanStack's React RendererChart hosts it (@tanstack/charts dist/react/RendererChart.js), without React: the renderer
// adapter (@tanstack/charts/adapter/renderer) over the chart's `motion()` renderer, the options it's handed, the host's box and the server
// markup. A framework renders the host and the surface elements and calls these at its own phases (React: react/runtime/surface.tsx).
import { createChartRendererAdapter } from "@tanstack/charts/adapter/renderer";
import { createChartA11yLayer, descriptionOf, KEYBOARD_HINT } from "../a11y/layer";
import { withHostPointer } from "../interaction/host-pointer";
import { px } from "../style";
import { finalPositions } from "./final-positions";
import { attachSvgMaskMirror } from "./svg-css-mask";
import { createSurfaceTextMeasure } from "./text-measure";

/** The host element's class: RendererChart.js:113, the reader's `className` after it. */
export const surfaceHostClass = className => (className ? `ts-chart-host ${className}` : "ts-chart-host");

/** The surface element (RendererChart.js:12-22): the renderer's svg goes in it. */
export const SURFACE_CLASS = "ts-chart-surface";
export const SURFACE_STYLE = { width: "100%", height: "100%" };

/** RendererChart.js:39-40: a finite positive aspect ratio, else none. */
const surfaceAspectRatio = aspectRatio => typeof aspectRatio === "number" && Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : undefined;

/** RendererChart.js:37: the chart's ids' prefix, the given one or the framework's generated id made id-safe. */
export const surfaceIdPrefix = (idPrefix, generatedId) => idPrefix ?? `ts-chart-${generatedId.replaceAll(/[^a-zA-Z0-9_-]/g, "")}`;

export const surfaceBox = (
  {
    width,
    height,
    aspectRatio
  }
) => {
  const ratio = surfaceAspectRatio(aspectRatio);
  let boxHeight;
  if (height !== undefined) {
    boxHeight = px(height);
  } else if (ratio === undefined) {
    boxHeight = px(320);
  }
  return {
    width: width === undefined ? "100%" : px(width),
    height: boxHeight,
    aspectRatio: height === undefined && ratio !== undefined ? String(ratio) : undefined,
  };
};

/** The host element's style (dist/react/RendererChart.js:104-110): the box, then `style` spread over it (a key it repeats keeps its place). */
export const surfaceHostStyle = (box, style) => {
  const out = { position: "relative", width: box.width };
  if (box.height !== undefined) { out.height = box.height; }
  if (box.aspectRatio !== undefined) { out["aspect-ratio"] = box.aspectRatio; }
  return { ...out, ...style };
};

/** The svg's description when the reader gives none: the family's summary of its data, then how the keyboard walks it. */
const describedBy = props => {
  const summary = descriptionOf(props.a11y?.describe)?.summary;
  if (summary === undefined) {
    return undefined;
  }
  const walkable = props.tabIndex !== -1 && props.definition.keyboard !== false && props.definition.focus !== false;
  return walkable ? `${summary} ${KEYBOARD_HINT}` : summary;
};

/** RendererChart.js:42-62: the adapter's options for the props, the aspect ratio checked, the width to lay out at before the first measure 640px.
 * The renderer hit-tests the final positions while its marks move (final-positions.ts): hover during an entrance lands on the data. */
export const surfaceOptions = (props, idPrefix) => ({
  renderer: finalPositions(props.renderer),
  ariaLabel: props.ariaLabel,
  ariaDescription: props.ariaDescription ?? describedBy(props),
  a11y: props.a11y,
  height: props.height,
  aspectRatio: surfaceAspectRatio(props.aspectRatio),
  width: props.width,
  initialWidth: props.initialWidth ?? 640,
  tabIndex: props.tabIndex,
  idPrefix,
  measureText: props.measureText,
  onFocusChange: props.onFocusChange,
  onFocusGroupChange: props.onFocusGroupChange,
  onSelect: props.onSelect,
  onRender: props.onRender,
  onTooltipBodyChange: props.onTooltipBodyChange,

  // Every chart follows the raw pointer stream where the browser has one (interaction/host-pointer.ts).
  definition: withHostPointer(props.definition)
});

export function createChartSurface(initial) {
  const adapter = createChartRendererAdapter(initial);
  let mounted = false;
  // The renderer's own measurer re-reads the host font on every update, forcing a style recalc (text-measure.ts): this one reads it after paints.
  const text = createSurfaceTextMeasure();
  let last;
  const a11y = createChartA11yLayer();
  // Stable, as the renderer keys its custom tooltip body on the callback's identity; each reads the latest options.
  const onFocusChange = point => {
    last?.options.onFocusChange?.(point);
    // SAFETY: the layer reads a point's datum only.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
    a11y.focus(point);
  };
  const onTooltipBodyChange = target => {
    last?.options.onTooltipBodyChange?.(target);
    a11y.tooltip(target?.element ?? null, target?.pinned === true);
  };
  // The CSS masks on the chart's SVG content, mirrored into SVG masks in the engines that can't draw them (svg-css-mask.ts; never in Blink).
  let masks;
  const update = (container, options) => {
    const measureText = options.measureText ?? text.current(container);
    adapter.update({ ...options, measureText, onFocusChange, onTooltipBodyChange: options.onTooltipBodyChange === undefined ? undefined : onTooltipBodyChange });
  };
  const fontChanged = () => {
    if (mounted && last) {
      update(last.container, last.options);
    }
  };
  return {
    prerender: () => adapter.prerender(),
    render(container, options) {
      last = { container, options };
      update(container, options);
      if (!mounted) {
        adapter.mount(container);
        mounted = true;
        masks = attachSvgMaskMirror(container);
      } else {
        masks?.refresh();
      }
      if (options.measureText === undefined) {
        text.rendered(container, fontChanged);
      }
      if (options.a11y !== undefined) {
        a11y.update(container, options.a11y, options.ariaLabel, options.idPrefix ?? "ts-chart");
      }
      // A surface without a name is a layer of another chart (a live line's y labels): decoration, hidden from assistive tech.
      if (options.ariaLabel === "" && container.getAttribute("aria-hidden") !== "true") {
        container.setAttribute("aria-hidden", "true");
      }
    },
    destroy() {
      masks?.detach();
      masks = undefined;
      adapter.destroy();
      text.destroy();
      a11y.destroy();
      mounted = false;
    },
  };
}
