"use client";;
import { createBeeswarmController } from "../core/beeswarm/controller";
import { NO_ROWS } from "../core/distribution/skeleton";
import { defineCarrier } from "../kit/role";
import { DistributionChart } from "../distribution/chart";

/**
 * A beeswarm: every observation a dot at its value, dodged across its category's band so none overlap (TanStack's `dodgeOffsets`), vertical or horizontal. Compose it from children: `Grid`, one or more `Beeswarm` series, `BeeswarmXAxis`, `BeeswarmYAxis` and `BeeswarmTooltip`. Dots pop in; hovering one dims the rest and shows its value.
 */
export function BeeswarmChart(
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
      create={createBeeswarmController}
      name="BeeswarmChart"
      props={props}
      style={style}>
      {children}
    </DistributionChart>
  );
}

/** A ready-made loading placeholder: `BeeswarmChart` with no data and `status="loading"`, its skeleton swarm shimmering under an optional label. */
export function BeeswarmChartLoading(
  {
    aspectRatio = "2 / 1",
    margin,
    label,
    className = "",
    orientation
  }
) {
  return <BeeswarmChart aspectRatio={aspectRatio} className={className} data={NO_ROWS} loadingLabel={label} margin={margin} orientation={orientation} status="loading" />;
}

/** One series of observations, one dot each, dodged apart along its category's line so none overlap. It renders nothing itself; place it in a `BeeswarmChart`. */
export const Beeswarm = /* @__PURE__ */ defineCarrier("beeswarm", "Beeswarm");
/** The axis along the bottom: the values, or the categories when vertical. It renders nothing itself; place it in a `BeeswarmChart`. */
export const BeeswarmXAxis = /* @__PURE__ */ defineCarrier("beeswarmXAxis", "BeeswarmXAxis");
/** The axis on the left: the categories, or the values when vertical. It renders nothing itself; place it in a `BeeswarmChart`. */
export const BeeswarmYAxis = /* @__PURE__ */ defineCarrier("beeswarmYAxis", "BeeswarmYAxis");
/** The hover and keyboard tooltip: the hovered observation's value and category. It renders nothing itself; place it in a `BeeswarmChart`. */
export const BeeswarmTooltip = /* @__PURE__ */ defineCarrier("beeswarmTooltip", "BeeswarmTooltip");
