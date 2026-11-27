"use client";;
import { createRidgelineController } from "../core/ridgeline/controller";
import { NO_ROWS } from "../core/distribution/skeleton";
import { defineCarrier } from "../kit/role";
import { DistributionChart } from "../distribution/chart";

/**
 * A ridgeline plot: each category's observations as a smoothed density ridge (TanStack's `binX` and `normalize`) on its own baseline, the ridges overlapping like a mountain range. Compose it from children: `Grid`, a `Ridgeline` series, `RidgelineXAxis`, `RidgelineYAxis` and `RidgelineTooltip`. Ridges rise in one after another; hovering one dims the rest and shows its summary.
 */
export function RidgelineChart(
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
      create={createRidgelineController}
      name="RidgelineChart"
      props={props}
      style={style}>
      {children}
    </DistributionChart>
  );
}

/** A ready-made loading placeholder: `RidgelineChart` with no data and `status="loading"`, its skeleton ridges shimmering under an optional label. */
export function RidgelineChartLoading(
  {
    aspectRatio = "2 / 1",
    margin,
    label,
    className = ""
  }
) {
  return <RidgelineChart aspectRatio={aspectRatio} categoryKey="" className={className} data={NO_ROWS} loadingLabel={label} margin={margin} status="loading" />;
}

/** One series of observations, drawn per category as a smoothed density ridge on its category's baseline. It renders nothing itself; place it in a `RidgelineChart`. */
export const Ridgeline = /* @__PURE__ */ defineCarrier("ridgeline", "Ridgeline");
/** The value axis along the bottom. It renders nothing itself; place it in a `RidgelineChart`. */
export const RidgelineXAxis = /* @__PURE__ */ defineCarrier("ridgelineXAxis", "RidgelineXAxis");
/** The category axis on the left, one ridge per category. It renders nothing itself; place it in a `RidgelineChart`. */
export const RidgelineYAxis = /* @__PURE__ */ defineCarrier("ridgelineYAxis", "RidgelineYAxis");
/** The hover and keyboard tooltip: the hovered ridge's median, quartiles and count. It renders nothing itself; place it in a `RidgelineChart`. */
export const RidgelineTooltip = /* @__PURE__ */ defineCarrier("ridgelineTooltip", "RidgelineTooltip");
