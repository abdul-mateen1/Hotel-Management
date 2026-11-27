// Called by the Band, Deadline and Weekends carriers as the chart reads or registers them (core/carriers/roles.ts `CARRIER_ENABLE`):
// using one is what bundles their builders, the date math and their pattern tiles (range-overlays.ts).
import { registerRanges } from "./features";
import { buildRangeOverlays, rangeDots, rangeResources, rangeTooltipBase } from "./range-overlays";

export const enableRanges = () => {
  registerRanges({ build: buildRangeOverlays, tooltipBase: rangeTooltipBase, dots: rangeDots, resources: rangeResources });
};
