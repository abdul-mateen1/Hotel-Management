// BarChart's pass outside any framework: everything the chart derives from its props and carriers (the defaults, the series, the definition
// and its renderer, the categories, the reveal timer, the tooltip's series inputs, the depth options, the owned stylesheet, the host's
// attributes and style), each held by a memo cell as the shell's useMemo held it, so a value keeps its identity while its inputs do.
// The controller (controller.ts) feeds it each input and internal change.
import { motion } from "@tanstack/charts/motion";
import { propsFor } from "../carriers/table";
import { memoCell } from "../memo";
import { bklitSurfaceStyle, DEFAULT_ANIMATION_MS, DEFAULT_MARGIN, parseAspectRatio } from "../theme";
import { buildBarDefinition } from "./definition";
import { barDepthConfigOf } from "./depth-entries";
import { hasDepth } from "./depth-feature";
import { MAX_INDEX } from "./hover";
import { resolveBarSeries } from "./model";
import { barStaticCss } from "./static-css";
import { barTooltipSeries } from "./tooltip";

/** One pass builder per chart instance, fed on every render. */
export function createBarPass() {
  const clock = { at: null };
  const snapCell = memoCell();
  const seriesCell = memoCell();
  const marginCell = memoCell();
  const builtCell = memoCell();
  const rendererCell = memoCell();
  const categoriesCell = memoCell();
  const tooltipCell = memoCell();
  const depthCell = memoCell();
  const cssCell = memoCell();
  const attrsCell = memoCell();
  const hostStyleCell = memoCell();
  return ({ props, table, uid, entered, updated, plot, legendHovered }) => {
    const {
      data,
      xDataKey = "name",
      animationDuration = DEFAULT_ANIMATION_MS,
      margin,
      aspectRatio = "2 / 1",
      style,
      barGap = 0.2,
      orientation = "vertical",
      stacked = false,
      stackGap = 0,
      squareSnap: squareSnapProp,
      status = "ready",
      barWidth,
    } = props;
    // Keyed on its values so an inline `squareSnap` object does not rebuild the definition every render.
    const snapGap = squareSnapProp?.squareGap;
    const snapGroupGap = squareSnapProp?.groupGap;
    const snapFit = squareSnapProp?.fit;
    const squareSnap = snapCell([snapGap, snapGroupGap, snapFit], () => (snapGap === undefined ? undefined : { squareGap: snapGap, groupGap: snapGroupGap, fit: snapFit }));
    const loading = status === "loading";
    const horizontal = orientation === "horizontal";
    const series = seriesCell([table], () => resolveBarSeries(table));
    const needsSeed = series.some((s) => s.squares) || hasDepth(table);
    const seed = needsSeed && !entered;
    const resolvedMargin = marginCell([margin], () => ({ ...DEFAULT_MARGIN, ...margin }));
    const built = builtCell(
      [loading, seed, clock, data, xDataKey, table, series, resolvedMargin, barGap, animationDuration, uid, orientation, stacked, stackGap, squareSnap, plot, updated, barWidth],
      () =>
        buildBarDefinition({
          data,
          xKey: xDataKey,
          table,
          series,
          margin: resolvedMargin,
          barGap,
          animationDuration,
          uid,
          horizontal,
          stacked,
          stackGap,
          squareSnap,
          seed,
          clock,
          updated,
          plot,
          loading,
          barWidth,
        }),
    );
    // `initial: "always"` replays the entrance on hydrated (server-rendered) SVG too.
    const renderer = rendererCell([animationDuration], () => motion({ initial: "always", transition: { type: "tween", duration: animationDuration } }));
    const categories = categoriesCell([data, xDataKey], () => data.map((d) => String(d[xDataKey])));
    const tooltip = tooltipCell([series], () => barTooltipSeries(series));
    const depthConfig = depthCell([table], () => barDepthConfigOf(table));
    // bklit bar-x-axis.tsx:91: the date pill hides ticks within tickerHalfWidth of the focused band centre.
    const tickerHalfWidth = propsFor(table, "barXAxis").at(0)?.tickerHalfWidth ?? 50;
    const hasSeries = series.length > 0;
    const staticCss = cssCell(
      [uid, built.hover, built.tickPositions, hasSeries, horizontal, tickerHalfWidth, built.entranceCss],
      () => barStaticCss({ uid, hover: built.hover, tickPositions: built.tickPositions, hasSeries, horizontal, tickerHalfWidth }) + built.entranceCss,
    );
    const legend = legendHovered !== null && legendHovered < MAX_INDEX ? String(legendHovered) : undefined;
    const hostAttrs = attrsCell([uid, loading, legend, built.gridAttrs], () => ({
      "data-bkm-chart": "bar",
      "data-bkm-bar": uid,
      "data-bkm-status": loading ? "loading" : undefined,
      "data-legend": legend,
      ...built.gridAttrs,
      "data-slot": "chart",
    }));
    // bklit's outer div carries `style={{ aspectRatio }}` from its first render (bar-chart.tsx:696-700); only the svg waits for the layout-effect mount.
    const hostStyle = hostStyleCell([aspectRatio], () => ({ width: "100%", position: "relative", "aspect-ratio": aspectRatio, ...bklitSurfaceStyle }));
    const fillHeight = style?.aspectRatio === "unset";
    return {
      data,
      xDataKey,
      animationDuration,
      orientation,
      horizontal,
      stacked,
      barGap,
      loading,
      series,
      needsSeed,
      margin: resolvedMargin,
      clock,
      built,
      renderer,
      categories,
      // bklit `canInteract = isLoaded` (bar-chart.tsx:549), set by a setTimeout at animationDuration + staggerMs, staggerMs =
      // data.length > 1 ? animationDuration * 0.4 : 0 (bklit bar-chart.tsx:381-384): hover is inert until then.
      readyDelay: animationDuration + (data.length > 1 ? animationDuration * 0.4 : 0),
      tooltip,
      depthConfig,
      staticCss,
      hostAttrs,
      hostStyle,
      fillHeight,
      chartAspect: fillHeight ? undefined : parseAspectRatio(aspectRatio),
      ariaLabel: props.ariaLabel ?? "Bar chart",
    };
  };
}
