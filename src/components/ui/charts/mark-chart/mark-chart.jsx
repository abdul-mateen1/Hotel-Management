// React's adapter over the mark chart controller (core/mark-chart/controller.ts), shared by every family on it (treemap, waffle, marimekko,
// streamgraph, diverging bars, tree, network): `createMarkChart(family, name)` is a chart component. It reads its children's carriers
// (`ChartTooltip`, the family's own), derives the view while rendering (`prepare`), hands the controller its input after every commit
// (`update`, layout), attaches it at mount and detaches it at unmount. It renders the host, the surface, the tooltip leaf (the
// `ChartTooltip`'s `content({ point, index })`, else the default body) and, while loading, the `loadingLabel` over the plot; the legend
// hover reaches the controller through a store. Hover never re-renders it.
"use client";;
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { warnOnce } from "../core/carriers/registry";
import { createMarkChartController } from "../core/mark-chart/controller";
import { writable } from "../core/store";
import { toCamel } from "../core/style";
import { useChartConfig, useStaticChartPreview } from "../kit/cartesian/chart-config";
import { useRenderStart } from "../kit/entrance/entrance-align";
import { useChartLegendHover } from "../kit/legend/legend";
import { LoadingLabel } from "../kit/loading-label";
import { readChildren } from "../kit/read-children";
import { useHydratingAttrs } from "../kit/use-hydrating";
import { useSanitizedId } from "../kit/use-sanitized-id";
import { ControllerSurface } from "../runtime/surface";

const NO_LEGEND = { legend: null, profitLoss: null };

/** Feeds the nearest `ChartLegendHoverProvider`'s hovered row to the controller's legend store (only this leaf re-renders on a legend hover). */
const LegendSync = (
  {
    store
  }
) => {
  const legend = useChartLegendHover().hoveredIndex;
  useEffect(() => {
    store.set(legend === null ? NO_LEGEND : { legend, profitLoss: null });
  }, [store, legend]);
  return null;
};

/** A chart component for `family`, named `displayName`. */
export const createMarkChart = (family, displayName) => Object.assign(function MarkChart(props) {
  const { className, style, children } = props;
  const uid = useSanitizedId();
  const staticPreview = useStaticChartPreview();
  const config = useChartConfig();
  const hydratingAttrs = useHydratingAttrs();
  const table = useMemo(() => readChildren(children), [children]);
  const input = { props: props, table };
  const [legendHover] = useState(() => writable(NO_LEGEND));
  const [controller] = useState(() => createMarkChartController(family, { uid, staticPreview, config, legendHover, warn: warnOnce }, input));
  controller.prepare(input);
  const view = useSyncExternalStore(controller.view.subscribe, controller.view.get, controller.view.get);
  const hostRef = useRef(null);
  const surfaceRef = useRef(null);
  const renderStart = useRenderStart();
  useLayoutEffect(() => { controller.update(input); });
  useLayoutEffect(() => {
    const host = hostRef.current;
    const surface = surfaceRef.current;
    if (!host || !surface) {
      return undefined;
    }
    controller.attach({ host, surface }, { renderStart: renderStart.current });
    return () => { controller.detach(); };
  }, [controller, renderStart]);
  useEffect(() => { controller.mounted(); }, [controller]);
  const carrier = view.tooltip;
  const renderTooltipBody = useMemo(() => context => {
    const datum = context.points[0]?.datum;
    const content = carrier?.content;
    return content === undefined || datum === undefined ? context.defaultBody : content({ index: datum.index, point: datum.row });
  }, [carrier]);
  const hostStyle = useMemo(() => toCamel(view.hostStyle), [view.hostStyle]);
  const label = view.loadingLabel;
  return (
    <div className={className} {...view.hostAttrs} {...hydratingAttrs} ref={hostRef} style={style === undefined ? hostStyle : { ...hostStyle, ...style }}>
      <ControllerSurface prerender={controller.prerender} renderTooltipBody={renderTooltipBody} style={view.surfaceStyle} surfaceRef={surfaceRef} tooltip={controller.tooltip} />
      {label === null ? null : <div style={toCamel(label.boxStyle)}><LoadingLabel text={label.text} /></div>}
      <LegendSync store={legendHover} />
    </div>
  );
}, { displayName });

/**
 * A family's loading placeholder, named `displayName`: `Chart` at `status="loading"` with the family's empty props (`family.placeholder`),
 * drawing its shimmering skeleton. Its `label` is the chart's `loadingLabel`; its other props (`aspectRatio`, `height`, a family's shape
 * props, `className`) pass through to the chart.
 */
export const createMarkChartLoading = (family, Chart, displayName) => Object.assign(function MarkChartLoading(
  {
    label,
    ...props
  }
) {
  // SAFETY: every mark chart takes `status` and `loadingLabel` (core/mark-chart/controller.ts), and a placeholder's props are its chart's.
  const chartProps = {
    ...family.placeholder,
    ...props,
    loadingLabel: label,
    status: "loading"
  };
  return <Chart {...chartProps} />;
}, { displayName });
