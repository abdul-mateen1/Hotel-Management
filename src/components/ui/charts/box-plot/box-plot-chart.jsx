"use client";;
import { createBoxPlotController } from "../core/box-plot/controller";
import { NO_ROWS } from "../core/distribution/skeleton";
import { defineCarrier } from "../kit/role";
import { DistributionChart } from "../distribution/chart";

/**
 * A box plot: each `BoxPlot` series' observations summarized per category (TanStack's `boxRows`: quartiles, median, 1.5 IQR whiskers, outliers), vertical or horizontal. Compose it from children: `Grid`, one or more `BoxPlot` series, `BoxPlotXAxis`, `BoxPlotYAxis` and `BoxPlotTooltip`. Boxes unfold from their middle; hovering a category dims the others and shows its summary.
 */
export function BoxPlotChart(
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
      create={createBoxPlotController}
      name="BoxPlotChart"
      props={props}
      style={style}>
      {children}
    </DistributionChart>
  );
}

/** A ready-made loading placeholder: `BoxPlotChart` with no data and `status="loading"`, its skeleton boxes shimmering under an optional label. */
export function BoxPlotChartLoading(
  {
    aspectRatio = "2 / 1",
    margin,
    label,
    className = "",
    orientation
  }
) {
  return <BoxPlotChart aspectRatio={aspectRatio} categoryKey="" className={className} data={NO_ROWS} loadingLabel={label} margin={margin} orientation={orientation} status="loading" />;
}

/** One series of observations, summarized per category: quartiles, median, Tukey whiskers and outliers. It renders nothing itself; place it in a `BoxPlotChart`. */
export const BoxPlot = /* @__PURE__ */ defineCarrier("boxPlot", "BoxPlot");
/** The axis along the bottom: the categories, or the values when horizontal. It renders nothing itself; place it in a `BoxPlotChart`. */
export const BoxPlotXAxis = /* @__PURE__ */ defineCarrier("boxPlotXAxis", "BoxPlotXAxis");
/** The axis on the left: the values, or the categories when horizontal. It renders nothing itself; place it in a `BoxPlotChart`. */
export const BoxPlotYAxis = /* @__PURE__ */ defineCarrier("boxPlotYAxis", "BoxPlotYAxis");
/** The hover and keyboard tooltip: the hovered category's quartiles, median, whiskers and outliers. It renders nothing itself; place it in a `BoxPlotChart`. */
export const BoxPlotTooltip = /* @__PURE__ */ defineCarrier("boxPlotTooltip", "BoxPlotTooltip");
