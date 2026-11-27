"use client";;
import { CHART_ROLE } from "../core/carriers/roles";

const SeriesBarCarrier = _props => null;

/** A bar series for a `ComposedChart`, drawn together with `Line` and `Area` series. Bars are grouped by default or stacked with `stacked`. It renders nothing itself; place it as a child of the chart. */
export const SeriesBar = /* @__PURE__ */ (() => Object.assign(SeriesBarCarrier, {
  [CHART_ROLE]: "seriesBar",
  displayName: "SeriesBar",
}))();
