// The depth builders register here when a BarDepth* carrier is used (each carrier calls depth.ts `enableBarDepth` as the chart reads or
// registers it, core/carriers/roles.ts `CARRIER_ENABLE`), so a plain bar chart does not bundle them.
import { propsFor } from "../carriers/table";

let feature;

export const registerDepth = next => {
  feature = next;
};

/** Whether the bars get their top trimmed by the perspective rise (Provider or Back present). */
export const hasDepth = table => propsFor(table, "barDepthBack").length > 0 || propsFor(table, "barDepthProvider").length > 0;

export const depthMarksFor = (...args) => feature?.marks(...args);
export const depthBarFor = (...args) => feature?.bar(...args);
