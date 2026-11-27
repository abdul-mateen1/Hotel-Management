// Called by the Area carrier as the chart reads or registers it (each framework's): using one is what bundles the `showValue` labels'
// layout and mark (value-labels.ts), so a line chart never does.
import { registerValueLabels } from "./features";
import { valueLabelsMark } from "./value-labels";

export const enableValueLabels = () => {
  registerValueLabels(valueLabelsMark);
};
