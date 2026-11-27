// Called by the LineBackdrop and TrendLine carriers as the chart reads or registers them (core/carriers/roles.ts `CARRIER_ENABLE`): using one
// is what bundles its builder (series-layers.ts).
import { registerBackdrop, registerTrend } from "./features";
import { backdropMarks, trendMarks } from "./series-layers";

export const enableLineBackdrop = () => {
  registerBackdrop({ marks: backdropMarks });
};

export const enableTrendLine = () => {
  registerTrend({ marks: trendMarks });
};
