// Called by RingGrid and RingLabels as the chart reads or registers them (core/carriers/roles.ts `CARRIER_ENABLE`): using one is what
// bundles the decor (decor.ts).
import { ringDecorScales, ringDecorVars, ringGridLayout, ringGridMarks, ringLabelMarks, ringLabelRows } from "./decor";
import { registerRingDecor } from "./features";

export const enableRingDecor = () => {
  registerRingDecor({ gridLayout: ringGridLayout, gridMarks: ringGridMarks, labelMarks: ringLabelMarks, labelRows: ringLabelRows, scales: ringDecorScales, vars: ringDecorVars });
};
