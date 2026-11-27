"use client";;
import { createWaterfallController } from "../core/waterfall/controller";
import { defineCarrier } from "../kit/role";
import { PlotChart } from "../plot/plot-chart";

/**
 * A bridge from a start to a total: each step's bar starts where the one before it ended, increases and decreases in their own colours,
 * subtotals and the total from zero, dashed connectors between them and each change as a label. Compose it from children: `Waterfall`,
 * `Grid`, `BarXAxis`, `BarYAxis` and `ChartTooltip`. Hovering a bar dims the others; the crosshair, a dot on its end and the category pill follow.
 */
export const WaterfallChart = /* @__PURE__ */ Object.assign(
  function WaterfallChart(props) {
    return <PlotChart create={createWaterfallController} name="WaterfallChart" props={props} />;
  },
  { displayName: "WaterfallChart" },
);

const NO_DATA = [];

/** Ready-made loading placeholder for a waterfall chart: shorthand for `<WaterfallChart status="loading" />` with no data, drawing its shimmering skeleton. */
export const WaterfallChartLoading = (
  {
    margin,
    aspectRatio,
    label,
    loadingLabel,
    className
  }
) => (<WaterfallChart aspectRatio={aspectRatio} className={className} data={NO_DATA} loadingLabel={label ?? loadingLabel} margin={margin} status="loading" />);

/** The steps: one bar per row from where the last ended, with connectors and value labels. It renders nothing itself; place it in a `WaterfallChart`. */
export const Waterfall = /* @__PURE__ */ defineCarrier("waterfall", "Waterfall");
