// `canvasRenderer`, the dense marks' (Line, Area, Scatter, HeatmapCells) `renderer={canvasRenderer}`: it paints that mark with TanStack's
// Canvas renderer (@tanstack/charts/canvas, docs/reference/rendering-and-export.md "Mark-level renderers") while the axes, grid, guides,
// focus layers and tooltip stay SVG. Only a chart that imports it bundles it: the core reads the prop through renderer.ts, which never
// imports this file. With a canvas mark, TanStack composes the chart as layers: a `.ts-chart-layers` root holding one surface per run of marks, the
// canvas run's being a `.ts-chart-canvas` root (CLS.canvas) that the kit's CSS dims, clips and sweeps in as one element.
//
// The kit's canvas renderer is TanStack's with two changes, both at its mount:
//   - A theme repaint only when the paint can have changed. TanStack's canvas repaints the whole chart (`requestRender(true)`: the
//     definition rebuilt, every mark repainted) on any `style` or `class` change of the chart's ancestors, to follow a theme. The kit
//     writes its own state there as `--bkm-*` variables (a drag's band, a zoom's transform, the brush's extent), so each drag step
//     would rebuild the chart. A forced render goes through when the device pixel ratio, the colour, the colour scheme or a custom
//     property other than the kit's own `--bkm-*` has changed since the last one.
//   - No focus paint. The kit's canvas marks carry no mark `states` and no focus guides (hover is host attributes and CSS, the
//     indicator is the kit's own overlay), so the canvas focus layers stay empty; TanStack would still walk every node of the canvas
//     scene on each pointer move (50,000 dots: ~3 ms a move) to find that out.
import { createCanvasChartRenderer } from "@tanstack/charts/canvas";
import { erase } from "../erase";

/** The kit's own custom properties: interaction and layout state, never a colour. */
const KIT_VAR = "--bkm-";
/** Theme tokens read whatever the browser lists in a computed style (some list no custom property). */
const TOKENS = [
  "--background",
  "--foreground",
  "--card",
  "--muted",
  "--muted-foreground",
  "--border",
  "--primary",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--chart-scale-01",
  "--chart-scale-02",
  "--chart-scale-03",
  "--chart-scale-04",
  "--chart-scale-05",
  "--chart-positive",
  "--chart-negative",
  "--chart-background",
  "--chart-foreground"
];

/** What a canvas repaint depends on, as one string: the pixel ratio, the colour and scheme, and the custom properties but the kit's. */
function paintSignature(el) {
  const view = el.ownerDocument.defaultView;
  if (!view) {
    return "";
  }
  const style = view.getComputedStyle(el);
  const parts = [String(view.devicePixelRatio), style.color, style.getPropertyValue("color-scheme")];
  for (const name of TOKENS) {
    parts.push(style.getPropertyValue(name));
  }
  for (let i = 0; i < style.length; i += 1) {
    const name = style.item(i);
    if (name.startsWith("--") && !name.startsWith(KIT_VAR)) {
      parts.push(`${name}:${style.getPropertyValue(name)}`);
    }
  }
  return parts.join("|");
}

const tanstackCanvas = /* @__PURE__ */ createCanvasChartRenderer();

/** A canvas paints a gradient between its stops' colours with their alpha applied (a 0-opacity stop is transparent black), so a fade to
 * nothing turns grey on the way; SVG fades the colour and its opacity apart. On a canvas a 0 stop keeps its colour at an alpha of 0.002. */
const CANVAS_CLEAR = 0.002;

/** TanStack's canvas renderer with the kit's mount (see the head of this file). One instance: adjacent canvas marks share its layer. */
const kitCanvas = /* @__PURE__ */ (() => ({
  ...tanstackCanvas,
  paintStops: stops => stops.map((stop) => (stop.opacity > 0 ? stop : { ...stop, opacity: CANVAS_CLEAR })),
  mount(container, requestRender) {
    let painted = "";
    const guarded = force => {
      if (force !== true) {
        requestRender(force);
        return;
      }
      const next = paintSignature(container);
      if (next !== painted) {
        painted = next;
        requestRender(true);
      }
    };
    const inner = tanstackCanvas.mount(container, guarded);
    painted = paintSignature(container);
    // The surface as mounted, with a focus paint that paints nothing (its own fields and methods are read through the prototype).
    const surface = Object.create(inner);
    Object.defineProperty(surface, "paintFocus", { value: () => undefined });
    return surface;
  },
}))();

/**
 * The canvas renderer of the dense marks: pass it as `renderer` on `Line`, `Area`, `Scatter` or `HeatmapCells` to paint that mark on one
 * canvas, for tens of thousands of points (the grid, axes, hover highlight, markers, crosshair and tooltip stay SVG).
 *
 * ```tsx
 * <Line dataKey="p50" renderer={canvasRenderer} />
 * ```
 */
// The brand only marks the kit's own instance for the prop's type (renderer.ts); at run time it is TanStack's renderer.
export const canvasRenderer = /* @__PURE__ */ erase(kitCanvas);
