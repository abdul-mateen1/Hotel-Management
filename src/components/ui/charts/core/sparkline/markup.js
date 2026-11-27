// A fixed-width sparkline's server markup (bklit-ui renders a sparkline with a `width` on the server; one that fills its parent has no
// width until measured, so it renders nothing there): the svg the controller draws at rest, as a markup tree (core/markup/node.ts), and
// the host's accessibility attributes. Each framework writes them on the server and the controller adopts that svg when it attaches
// (controller.ts `adopt`), so a hydrated sparkline keeps the server's elements: no redraw, no second enter, no flash. Element for element
// and attribute for attribute it is what the controller's `build`, `paint` and `drawFrame` write (packages/site/lib/charts/
// kit-sparkline-ssr.test.ts checks it against the controller's own drawing).
import { el, markupToString } from "../markup/node";
import { computeSparklineDomain, computeSparklineLayout, describeSparkline, resolveSparklineValues } from "./geometry";
import { SPARKLINE_LINE_DASH, sparklineDotAttrs, sparklineLook, sparklineStrokeAttrs } from "./look";
import { sparklineAreaPath, sparklineBarsPath, sparklineLinePath } from "./paths";

const UNSAFE_ID = /[^\w-]/g;

/** The area's gradient id from the framework's hydration-stable id (React's `useId`, Vue's `useId`, Svelte's `$props.id()`, Solid's `createUniqueId`). */
export const sparklineFillId = idPrefix => `bkm-sp-${idPrefix.replaceAll(UNSAFE_ID, "_")}-fill`;

/** The host's role, label and tab stop, as the controller's `listen` writes them. */
export function sparklineHostAttrs(props) {
  const label = props["aria-label"] ?? props.ariaLabel ?? describeSparkline(resolveSparklineValues(props.data, props.dataKey));
  return props.interactive === false ? { role: "img", "aria-label": label } : { role: "img", "aria-label": label, tabindex: 0, "data-interactive": "" };
}

const lastDefined = (l) => l.points.findLast((point) => Number.isFinite(point.y));

/** The series: the line's path, the area's group (fill, then stroke) or the bars' group. */
const series = (kind, look, layout, fillId) => {
  if (kind === "bar") {
    return el("g", {}, [el("path", { "data-fade": "", fill: look.color, d: sparklineBarsPath(layout, look.barGap, look.barRadius) })]);
  }
  const line = sparklineLinePath(layout.points, look.curve);
  if (kind === "line") {
    return el("path", { "data-fade": "", ...sparklineStrokeAttrs(look), ...SPARKLINE_LINE_DASH, d: line });
  }
  const fill = look.fill === "gradient" ? { fill: `url(#${fillId})`, "fill-opacity": 1 } : { fill: look.color, "fill-opacity": look.fillOpacity };
  return el("g", { "data-fade": "" }, [
    el("path", { ...fill, d: sparklineAreaPath(layout.points, look.curve, layout.baselineY) }),
    el("path", { ...sparklineStrokeAttrs(look), d: line }),
  ]);
};

/**
 * The svg a sparkline of `props.width` draws at rest, or `null` without a fixed width (it is measured on the client). The enter is not in
 * it: a hydrated sparkline is already on screen, so the controller doesn't play it again. A controlled `hoverIndex` is drawn by the
 * client after it adopts the svg; the server writes the resting sparkline (with its end dot).
 */
export function sparklineSvgTree(kind, props, idPrefix) {
  const width = props.width;
  if (width === undefined || !(width > 0)) {
    return null;
  }
  const look = sparklineLook(kind, props);
  const values = resolveSparklineValues(props.data, props.dataKey);
  const layout = computeSparklineLayout(values, width, look.height, look.padding, computeSparklineDomain(values, look.yMin, look.yMax, kind === "bar"), kind === "bar" ? "band" : "point");
  const fillId = sparklineFillId(idPrefix);
  const children = [];
  if (kind === "area" && look.fill === "gradient") {
    children.push(
      el("defs", {}, [
        el("linearGradient", { id: fillId, x1: 0, x2: 0, y1: 0, y2: 1 }, [
          el("stop", { "stop-color": look.color, "stop-opacity": look.fillOpacity }),
          el("stop", { offset: 1, "stop-opacity": 0, "stop-color": look.color }),
        ]),
      ]),
    );
  }
  children.push(series(kind, look, layout, fillId));
  const last = lastDefined(layout);
  const hovering = props.hoverIndex !== undefined && props.hoverIndex !== null && layout.points[props.hoverIndex] !== undefined;
  if (look.endDot && !hovering && last !== undefined) {
    children.push(el("circle", { ...sparklineDotAttrs(look), cx: last.x, cy: last.y }));
  }
  return el("svg", { "aria-hidden": "true", width, height: look.height }, children);
}

/** `sparklineSvgTree` as markup, `""` without a fixed width: what a framework writes into the host on the server. */
export const sparklineServerMarkup = (kind, props, idPrefix) => {
  const tree = sparklineSvgTree(kind, props, idPrefix);
  return tree === null ? "" : markupToString(tree);
};
