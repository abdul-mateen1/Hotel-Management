// A ScatterChart's description (core/a11y/describe.ts): one row per date, one column per Scatter series (and Line drawn with it).
import { propsFor } from "../carriers/table";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { describeRowsChart } from "../a11y/rows";
import { namedSeries } from "../cartesian/describe";

export const scatterA11y = (data, xDataKey, table, formatX) => ({
  describe: () =>
    describeRowsChart({
      kind: "Scatter chart",
      unit: "points",
      data,
      xKey: xDataKey,
      dates: true,
      xFormat: formatX,
      series: namedSeries(table, ["scatter", "line"]).map((s) => ({ key: s.dataKey, label: s.label })),
    }),

  dataTable: propsFor(table, DATA_TABLE_ROLE)[0]
});
