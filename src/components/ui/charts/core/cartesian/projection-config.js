// bklit-ui projection-config.ts `extractProjectionLineConfigs`: a ProjectionLine as the chart reads it (its y axis and two or more points,
// which widen the domains: core/helpers.ts `mergeProjectionYDomain`, `mergeProjectionXDomainMax`), from a list of ProjectionLine props or
// a chart's carrier table.
import { propsFor } from "../carriers/table";
import { axisId } from "./series";

const isTable = source => source instanceof Map;

/** The configs of the ProjectionLines with at least two points, their dates as `Date`s. */
export function projectionLineConfigsOf(source) {
  const list = isTable(source) ? propsFor(source, "projectionLine") : source;
  const out = [];
  for (const props of list) {
    const data = (props.data ?? []).map((point) => ({ date: point.date instanceof Date ? point.date : new Date(point.date), value: point.value }));
    if (data.length >= 2) {
      out.push({ yAxisId: axisId(props.yAxisId), data });
    }
  }
  return out;
}
