// A SankeyChart's description (core/a11y/describe.ts): one row per flow, from its source node to its target with its value, in the
// tooltip's own format and value label (SankeyTooltip `formatValue`, `valueLabel`).
import { describeFlows } from "../a11y/describe";

export const sankeyA11y = (data, format, valueLabel, dataTable) => ({
  describe: () =>
    describeFlows({
      kind: "Sankey diagram",
      links: data.links,
      nodeCount: data.nodes.length,
      source: (l) => data.nodes[Number(l.source)]?.name ?? String(l.source),
      target: (l) => data.nodes[Number(l.target)]?.name ?? String(l.target),
      value: (l) => l.value,
      valueLabel: valueLabel ?? "Value",
      format,
    }),

  dataTable
});
