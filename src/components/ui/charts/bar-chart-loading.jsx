// bklit bar-chart-loading.tsx: a thin shortcut for `<BarChart status="loading" />`; the chart owns the shimmer skeleton.
"use client";;
import { BarChart } from "./bar-chart";

const EMPTY_DATA = [];

/** Ready-made loading placeholder for a bar chart: shorthand for `<BarChart status="loading" />` with no data, drawing the shimmering skeleton bars. */
const BarChartLoading = (
  {
    margin,
    aspectRatio = "2 / 1",
    className = "",
    loadingFill
  }
) => (<BarChart aspectRatio={aspectRatio} className={className} data={EMPTY_DATA} loadingFill={loadingFill} margin={margin} status="loading" />);

export { BarChartLoading };
