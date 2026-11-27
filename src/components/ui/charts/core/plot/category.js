import { focusNearestX } from "@tanstack/charts/focus";
import { scaleBand } from "@tanstack/charts/scales/band";
import { fittingCategories, fittingValueTicks } from "../axis-fit";
import { propsFor } from "../carriers/table";
import { scaleLinear } from "../scales";
import { DEFAULT_MARGIN } from "../theme";
import { categoryAxis, categoryDomain, scaleGrid, valueAxis, valueFormat } from "./definition";

export const categoryCarriers = table => ({
  grid: propsFor(table, "grid").at(0),
  xAxis: propsFor(table, "barXAxis").at(0),
  yAxis: propsFor(table, "barYAxis").at(0),
  tooltip: propsFor(table, "tooltip").at(0)
});

/** The frame's margin: bklit's 40px all round, the reader's over it. */
export const categoryMargin = margin => ({
  ...DEFAULT_MARGIN,
  ...margin
});

/** Category `index`'s band centre within the plot, at a category axis `inner` px long. */
export const bandCenter = (frame, index, inner) => {
  const scale = scaleBand().domain(categoryDomain(frame.count)).range([0, inner]).padding(frame.padding);
  return (scale(String(index)) ?? 0) + scale.bandwidth() / 2;
};

/** A category's bandwidth within the plot. */
export const bandWidth = (frame, inner) => scaleBand().domain(categoryDomain(frame.count)).range([0, inner]).padding(frame.padding).bandwidth();

/** A value's position within the plot along the value axis (`inner` px long): from the bottom (vertical) or the left (horizontal). */
export const valueOffset = (frame, value, inner) => {
  const [lo, hi] = frame.domain;
  const t = (value - lo) / (hi - lo || 1);
  return frame.horizontal ? t * inner : inner - t * inner;
};

/** The two scales: categories (the row indices as strings, labelled) and values (`frame.domain`), on the sides the orientation puts them.
 * The value ticks take the value axis' `formatValue`, else `format` (the series'), else bklit's. In a chart `width` px wide, the axis
 * along the bottom thins its labels when they would run together: every n-th category, or fewer value ticks (core/axis-fit.ts). */
export function categoryScales(frame, carriers, format, width = 0) {
  const { grid, xAxis, yAxis } = carriers;
  const categoryAxisProps = frame.horizontal ? yAxis : xAxis;
  const valueAxisProps = frame.horizontal ? xAxis : yAxis;
  const across = width - frame.margin.left - frame.margin.right;
  const domain = categoryDomain(frame.count);
  const category = {
    scale: scaleBand().domain(domain).padding(frame.padding),
    grid: false,
    axis: categoryAxis(frame.labels, frame.horizontal ? "y" : "x", categoryAxisProps !== undefined, frame.horizontal ? undefined : fittingCategories(domain, frame.labels, across)),
  };
  const ticks = (valueAxisProps)?.numTicks ?? grid?.numTicksRows ?? 5;
  const formatTick = valueFormat({ formatValue: format, ...(valueAxisProps) });
  const value = {
    scale: scaleLinear().domain([...frame.domain]),
    // The value axis' rules: `Grid` `horizontal` on a vertical chart, `vertical` (by default) on a horizontal one.
    grid: frame.horizontal ? scaleGrid(grid === undefined ? undefined : { ...grid, vertical: grid.vertical ?? true }, "x") : scaleGrid(grid, "y"),
    axis: valueAxis(formatTick, ticks, valueAxisProps !== undefined, frame.horizontal ? "x" : "y", frame.horizontal ? fittingValueTicks(frame.domain, ticks, formatTick, across) : undefined),
  };
  return frame.horizontal ? { x: value, y: category } : { x: category, y: value };
}

const outside = (value, start, length) => value < start || value > start + length;

/** The focus: the `hitId` mark's point whose band is nearest the pointer along the category axis, while the pointer is in the plot. */
export function categoryFocus(hitId, frame, size) {
  const { margin, horizontal } = frame;
  const hits = points => points.filter((p) => p.markId === hitId);
  return {
    ...focusNearestX,
    resolve: (points, context) => {
      const { width, height } = size.get();
      const innerWidth = width - margin.left - margin.right;
      const innerHeight = height - margin.top - margin.bottom;
      if (width > 0 && (outside(context.x, margin.left, innerWidth) || outside(context.y, margin.top, innerHeight))) {
        return [];
      }
      let best;
      let distance = Number.POSITIVE_INFINITY;
      for (const point of hits(points)) {
        const d = Math.abs(horizontal ? point.y - context.y : point.x - context.x);
        if (d < distance) {
          distance = d;
          best = point;
        }
      }
      return best === undefined ? [] : [best];
    },
    group: (_points, context) => [context.point],
    navigation: points => hits(points).toSorted((a, b) => (horizontal ? a.y - b.y : a.x - b.x)),
  };
}

/** bklit's hover chrome on a vertical category chart (none horizontal): the crosshair, a dot per value and the category pill, as
 * `ChartTooltip`'s `showCrosshair`, `showDots` and `showDatePill` say. `rowOf(index)` is the row the overlay is focused with. */
export function categoryChrome(frame, tooltip, dots, rowIndex) {
  if (tooltip === undefined || frame.horizontal) {
    return null;
  }
  const indexOfRow = row => rowIndex.get(row) ?? -1;
  const overlayDots = tooltip.showDots === false
    ? []
    : dots.map(dot => {
        const fill = typeof dot.color === "string" ? dot.color : dot.color(0);
        return {
          yAxis: "y",
          valueOf: () => undefined,
          at: (_row, plot, key) => {
            const value = dot.valueOf(key);
            return value === undefined || !Number.isFinite(value) ? undefined : { dx: 0, y: valueOffset(frame, value, plot.innerHeight) };
          },
          shapes: [{ r: tooltip.dotSize ?? 5, fill, ...(typeof dot.color === "string" ? null : { fillOf: (row) => (dot.color)(indexOfRow(row)) }), stroke: "var(--chart-background)", strokeWidth: tooltip.dotStrokeWidth ?? 2 }],
          glide: true,
        };
      });
  const model = {
    crosshair: tooltip.showCrosshair === false ? null : { color: "var(--chart-crosshair)", width: 1, dash: tooltip.indicatorDasharray },
    pill: tooltip.showDatePill === false ? null : { labels: frame.labels, layout: null },
    dots: overlayDots,
    indexOf: (key) => key,
    xOf: (key, plot) => bandCenter(frame, key, plot.innerWidth),
  };
  return { model, keyOf: (index) => index };
}

// --- The loading skeleton's placement (core/plot/loading.ts) ----------------------------------------------------------------------------
// A category family lays its skeleton out on its own frame, so the shapes sit on the bands the axis labels: in shares of the value axis
// (0 its start, 1 its end), converted to the plot's pixels here.

/** The skeleton's frame: the chart's, or `fallback` evenly spaced bands when it has no rows yet (a placeholder with no data). */
export const skeletonFrame = (frame, fallback) => (frame.count > 0 ? frame : { ...frame, count: fallback, labels: [] });

/** Where zero sits on the value axis, as a share of it (clamped into the domain): a skeleton's stems and bars start there. */
export const zeroShare = frame => {
  const [lo, hi] = frame.domain;
  return Math.min(1, Math.max(0, (0 - lo) / (hi - lo || 1)));
};

/** A skeleton bar on band `index` from share `from` to share `to` of the value axis, `thickness` px across (the band's width by default). */
export function categorySpan(frame, size, index, from, to, options = {}) {
  const across = frame.horizontal ? size.height : size.width;
  const along = frame.horizontal ? size.width : size.height;
  const center = bandCenter(frame, index, across);
  const thick = Math.min(options.thickness ?? Number.POSITIVE_INFINITY, bandWidth(frame, across));
  const lo = Math.min(from, to) * along;
  const hi = Math.max(from, to) * along;
  const radius = Math.min(options.radius ?? 0, thick / 2);
  return frame.horizontal
    ? { kind: "rect", x: lo, y: center - thick / 2, width: hi - lo, height: thick, radius, tone: options.tone }
    : { kind: "rect", x: center - thick / 2, y: along - hi, width: thick, height: hi - lo, radius, tone: options.tone };
}

/** A skeleton dot on band `index` at share `at` of the value axis. */
export function categoryDot(frame, size, index, at, r, tone) {
  const center = bandCenter(frame, index, frame.horizontal ? size.height : size.width);
  return frame.horizontal ? { kind: "dot", x: at * size.width, y: center, r, tone } : { kind: "dot", x: center, y: size.height * (1 - at), r, tone };
}
