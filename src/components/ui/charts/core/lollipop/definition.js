// The lollipop chart as one native TanStack definition (TanStack Charts' "Reduce visual weight with lollipops",
// docs/examples/bars-and-rankings.md, in bklit's look): per row a thin `link` stem from zero to the value and a `dot` head with the chart
// background as its ring, optional value labels, on the category frame every category plot family shares (core/plot/category.ts):
// BarXAxis / BarYAxis / Grid, the tooltip, and vertical, bklit's crosshair, a dot on the head and the category pill.
import { barX, barY, defineChart, dot, text } from "@tanstack/charts";
import { propsFor } from "../carriers/table";
import { erase } from "../erased-types";
import { intFmt } from "../format";
import { memoCell } from "../memo";
import { bklitTheme, parseAspectRatio } from "../theme";
import { categoryCarriers, categoryChrome, categoryDot, categoryFocus, categoryMargin, categoryScales, categorySpan, skeletonFrame, zeroShare } from "../plot/category";
import { hoverDimCss, lateFadeCss, PLOT_FADE_KEYFRAMES, PLOT_POP_KEYFRAMES, popInCss } from "../plot/css";
import { enterMotion, focusCopy, itemKey, plotEnter, plotTooltip, stagger, valueDomain } from "../plot/definition";
import { skeletonBetween, skeletonSeed } from "../plot/loading";
import { describeLollipop } from "../plot/describe";

const MARK = {
  stems: "lp-stems",
  heads: "lp-heads",
  labels: "lp-labels",
  hit: "lp-hit"
};

const numberOf = value => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Skeleton lollipops when there are no rows yet. */
const SKELETON_POPS = 10;

/** The loading skeleton: a stem from the zero line and a head on each band, at seeded lengths (to either side when the axis spans zero). */
const lollipopSkeleton = (chart, stemWidth, radius) => {
  const frame = skeletonFrame(chart, SKELETON_POPS);
  const base = zeroShare(frame);
  const ends = Array.from({ length: frame.count }, (_, i) => {
    const down = base > 0.05 && (base > 0.95 || skeletonSeed(i, 11) < 0.35);
    const room = down ? base : 1 - base;
    return base + (down ? -1 : 1) * room * skeletonBetween(i, 0.3, 0.88, 13);
  });
  return (size) => ends.flatMap((end, i) => [
    categorySpan(frame, size, i, base, end, { thickness: stemWidth, radius: stemWidth / 2, tone: 0.6 }),
    categoryDot(frame, size, i, end, radius),
  ]);
};

function createLollipopBuilder() {
  const cell = memoCell();
  return (
    {
      props,
      table,
      scope,
      size
    }
  ) => {
    const series = propsFor(table, "lollipop").at(0);
    const carriers = categoryCarriers(table);
    return cell([props, series, carriers.grid, carriers.xAxis, carriers.yAxis, carriers.tooltip], () => {
      const xKey = props.xDataKey ?? "name";
      const horizontal = props.orientation === "horizontal";
      const pops = series === undefined ? [] : props.data.map((row, index) => ({ index, value: numberOf(row[series.dataKey]), label: String(row[xKey] ?? ""), row }));
      const margin = categoryMargin(props.margin);
      const frame = { count: pops.length, labels: pops.map((p) => p.label), horizontal, padding: 0.2, margin, domain: valueDomain(pops.map((p) => p.value)) };
      const color = series?.color ?? "var(--chart-1)";
      const format = series?.formatValue ?? intFmt;
      const enter = plotEnter(props);
      const delayOf = stagger(enter, pops.length);
      const cat = p => String(p.index);
      const at = { x: horizontal ? (p) => p.value : cat, y: horizontal ? cat : (p) => p.value };
      const radius = series?.radius ?? 6;
      // A stem is a thin bar from zero: the renderer grows it from its baseline on the first paint, as it does bklit's bars.
      const stemWidth = series?.strokeWidth ?? 2;
      const stem = (id, motion, opacity) => {
        const common = { key: (p) => itemKey(p.index), fill: color, fillOpacity: opacity, maxThickness: stemWidth, radius: stemWidth / 2, motion: motion ? enterMotion(enter, (p, i) => delayOf(p?.index ?? i)) : false };
        return horizontal ? barX(pops, { ...common, id, y: cat, x: (p) => p.value }) : barY(pops, { ...common, id, x: cat, y: (p) => p.value });
      };
      const head = (id, motion) =>
        dot(pops, { id, x: at.x, y: at.y, key: (p) => itemKey(p.index), r: radius, fill: color, stroke: "var(--chart-background)", strokeWidth: 2, motion: motion ? enterMotion(enter, () => 0) : false });
      const label = (id, fill) =>
        text(pops, { id, x: at.x, y: at.y, text: (p) => format(p.value), key: (p) => itemKey(p.index), fill, fontSize: 12, fontWeight: 500, anchor: horizontal ? "start" : "middle", dx: horizontal ? radius + 8 : 0, dy: horizontal ? 0 : -(radius + 10), motion: false });
      const marks = [];
      const copies = [];
      const dims = [];
      const late = [];
      if (series !== undefined) {
        const stemOpacity = series.stemOpacity ?? 0.45;
        marks.push(stem(MARK.stems, true, stemOpacity), head(MARK.heads, true));
        copies.push(focusCopy(stem(`${MARK.stems}-hover`, false, Math.min(1, stemOpacity + 0.35))), focusCopy(head(`${MARK.heads}-hover`, false)));
        dims.push(MARK.stems, MARK.heads);
        if (series.showValues === true) {
          marks.push(label(MARK.labels, "var(--chart-label)"));
          copies.push(focusCopy(label(`${MARK.labels}-hover`, "var(--chart-foreground)")));
          dims.push(MARK.labels);
          late.push(MARK.labels);
        }
      }
      const hit = dot(pops, { id: MARK.hit, x: at.x, y: at.y, key: (p) => itemKey(p.index), r: 1, fillOpacity: 0, motion: false });
      const definition = defineChart(erase({
        chart: ({
          width,
          height
        }) => {
          size.set(width, height);
          return { marks: [...marks, ...copies, hit], scales: categoryScales(frame, carriers, series?.formatValue, width), margin, theme: bklitTheme };
        },
        focus: categoryFocus(MARK.hit, frame, size),
        maxFocusDistance: Number.POSITIVE_INFINITY,
        focusRing: false,
        tooltip: plotTooltip(carriers.tooltip, horizontal ? "point" : "column", {}),
      }));
      const name = series?.label ?? series?.dataKey ?? "";
      const items = pops.map((p) => ({ datum: p.row, index: p.index, title: p.label, rows: [{ color, label: name, value: format(p.value) }] }));
      const popSet = new Set(pops);
      const rowIndex = new Map(pops.map((p) => [p.row, p.index]));
      const chrome = categoryChrome(frame, carriers.tooltip, [{ valueOf: (i) => pops[i]?.value, color }], rowIndex);
      const reveal = enter.animate ? enter.durationMs : 0;
      // The heads pop in as their stems arrive (the renderer gives dots no first-paint entrance).
      const run = reveal * 0.6;
      const css = [
        hoverDimCss(scope, dims.map((id) => ({ id })), series?.fadedOpacity),
        reveal > 0 ? `${PLOT_FADE_KEYFRAMES}${PLOT_POP_KEYFRAMES}${lateFadeCss(scope, late, reveal * 0.75)}${popInCss(scope, MARK.heads, "circle", pops.map((p) => delayOf(p.index) + run * 0.7))}` : "",
      ].join("");
      return {
        definition,
        items,
        itemOf: (datum) => (popSet.has(datum) ? (datum).index : -1),
        margin,
        box: { aspectRatio: parseAspectRatio(props.aspectRatio ?? "2 / 1") },
        describe: () => describeLollipop(props.data, xKey, table),
        ariaLabel: props.ariaLabel ?? "Lollipop chart",
        ariaDescription: props.ariaDescription,
        css,
        chrome,
        skeleton: lollipopSkeleton(frame, stemWidth, radius),
      };
    });
  };
}

/** The lollipop family on the shared plot controller (core/plot/controller.ts). */
export const lollipopFamily = () => ({
  chart: "lollipop",
  build: createLollipopBuilder()
});
