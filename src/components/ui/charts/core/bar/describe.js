// A BarChart's description (core/a11y/describe.ts): one row per category (or date), one column per Bar / BarSquares series, named by their
// labels, values in each bar's own value-label format.
import { propsFor } from "../carriers/table";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { describeRowsChart } from "../a11y/rows";

export const barA11y = input => ({
  describe: () =>
    describeRowsChart({
      kind: [input.horizontal ? "Horizontal" : "", input.stacked ? "stacked" : "", "bar chart"].filter(Boolean).join(" ").replace(/^./, (c) => c.toUpperCase()),
      unit: input.series.length > 1 ? "groups" : "bars",
      data: input.data,
      xKey: input.xDataKey,
      loading: input.loading,
      series: input.series.map((s) => ({ key: s.key, label: s.bar?.label ?? s.squares?.label, format: s.bar?.valueLabelFormatter })),
    }),

  dataTable: propsFor(input.table, DATA_TABLE_ROLE)[0]
});
