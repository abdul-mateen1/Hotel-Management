"use client";;
import { createHistogramController } from "../core/histogram/controller";
import { NO_ROWS } from "../core/distribution/skeleton";
import { defineCarrier } from "../kit/role";
import { DistributionChart } from "../distribution/chart";

/**
 * A histogram: each `Histogram` series' observations counted in shared bins (TanStack's `binX`), stacked or overlapping. Compose it from
 * children: `Grid`, one or more `Histogram` series, `HistogramXAxis`, `HistogramYAxis` and `HistogramTooltip`. Bars grow in from the
 * baseline; hovering a bin's column dims the others and shows each series' count.
 */
export function HistogramChart(
  {
    className,
    style,
    children,
    ...props
  }
) {
  return (
    <DistributionChart
      className={className}
      create={createHistogramController}
      name="HistogramChart"
      props={props}
      style={style}>
      {children}
    </DistributionChart>
  );
}

/** A ready-made loading placeholder: `HistogramChart` with no data and `status="loading"`, its skeleton bins shimmering under an optional label. */
export function HistogramChartLoading(
  {
    aspectRatio = "2 / 1",
    margin,
    label,
    className = ""
  }
) {
  return <HistogramChart aspectRatio={aspectRatio} className={className} data={NO_ROWS} loadingLabel={label} margin={margin} status="loading" />;
}

/** One series of observations, binned on the chart's shared bins: its `dataKey` column of every row. It renders nothing itself; place it in a `HistogramChart`. */
export const Histogram = /* @__PURE__ */ defineCarrier("histogram", "Histogram");
/** The histogram's value axis along the bottom. It renders nothing itself; place it in a `HistogramChart`. */
export const HistogramXAxis = /* @__PURE__ */ defineCarrier("histogramXAxis", "HistogramXAxis");
/** The histogram's count axis on the left. It renders nothing itself; place it in a `HistogramChart`. */
export const HistogramYAxis = /* @__PURE__ */ defineCarrier("histogramYAxis", "HistogramYAxis");
/** The hover and keyboard tooltip: the hovered bin's range and each series' count. It renders nothing itself; place it in a `HistogramChart`. */
export const HistogramTooltip = /* @__PURE__ */ defineCarrier("histogramTooltip", "HistogramTooltip");
