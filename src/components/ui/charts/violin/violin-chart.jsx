"use client";;
import { createViolinController } from "../core/violin/controller";
import { NO_ROWS } from "../core/distribution/skeleton";
import { defineCarrier } from "../kit/role";
import { DistributionChart } from "../distribution/chart";

/**
 * A violin plot: each `Violin` series' observations per category as a mirrored, smoothed density (TanStack's `binY` and `normalize`) with an inner box and median, vertical or horizontal. Compose it from children: `Grid`, one or more `Violin` series, `ViolinXAxis`, `ViolinYAxis` and `ViolinTooltip`. Violins unfold from their middle; hovering a category dims the others and shows its summary.
 */
export function ViolinChart(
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
      create={createViolinController}
      name="ViolinChart"
      props={props}
      style={style}>
      {children}
    </DistributionChart>
  );
}

/** A ready-made loading placeholder: `ViolinChart` with no data and `status="loading"`, its skeleton violins shimmering under an optional label. */
export function ViolinChartLoading(
  {
    aspectRatio = "2 / 1",
    margin,
    label,
    className = "",
    orientation
  }
) {
  return <ViolinChart aspectRatio={aspectRatio} categoryKey="" className={className} data={NO_ROWS} loadingLabel={label} margin={margin} orientation={orientation} status="loading" />;
}

/** One series of observations, drawn per category as a mirrored density with its quartiles inside. It renders nothing itself; place it in a `ViolinChart`. */
export const Violin = /* @__PURE__ */ defineCarrier("violin", "Violin");
/** The axis along the bottom: the categories, or the values when horizontal. It renders nothing itself; place it in a `ViolinChart`. */
export const ViolinXAxis = /* @__PURE__ */ defineCarrier("violinXAxis", "ViolinXAxis");
/** The axis on the left: the values, or the categories when horizontal. It renders nothing itself; place it in a `ViolinChart`. */
export const ViolinYAxis = /* @__PURE__ */ defineCarrier("violinYAxis", "ViolinYAxis");
/** The hover and keyboard tooltip: the hovered category's median, quartiles and range. It renders nothing itself; place it in a `ViolinChart`. */
export const ViolinTooltip = /* @__PURE__ */ defineCarrier("violinTooltip", "ViolinTooltip");
