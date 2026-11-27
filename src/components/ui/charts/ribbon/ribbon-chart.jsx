"use client";;
import { createRibbonController } from "../core/ribbon/controller";
import { defineCarrier } from "../kit/role";
import { PlotChart } from "../plot/plot-chart";

/**
 * A value over time and how far it spreads: bands between low and high bounds (quantile ranges, forecast intervals), widest first, and a
 * line through them (the median, the forecast). Compose it from children: `Ribbon`s, `RibbonLine`s, `Grid`, `XAxis`, `YAxis` and
 * `ChartTooltip`. Hovering shows the crosshair, a dot on each line, the date pill and every line's value and band's range.
 */
export const RibbonChart = /* @__PURE__ */ Object.assign(
  function RibbonChart(props) {
    return <PlotChart create={createRibbonController} name="RibbonChart" props={props} />;
  },
  { displayName: "RibbonChart" },
);

const NO_DATA = [];

/** Ready-made loading placeholder for a ribbon chart: shorthand for `<RibbonChart status="loading" />` with no data, drawing its shimmering skeleton. */
export const RibbonChartLoading = (
  {
    margin,
    aspectRatio,
    label,
    loadingLabel,
    className
  }
) => (<RibbonChart aspectRatio={aspectRatio} className={className} data={NO_DATA} loadingLabel={label ?? loadingLabel} margin={margin} status="loading" />);

/** A band between a low and a high bound over time. It renders nothing itself; place it in a `RibbonChart`. */
export const Ribbon = /* @__PURE__ */ defineCarrier("ribbon", "Ribbon");
/** A line through the ribbons (the median, the forecast). It renders nothing itself; place it in a `RibbonChart`. */
export const RibbonLine = /* @__PURE__ */ defineCarrier("ribbonLine", "RibbonLine");
