// A RadialChart's description (core/a11y/describe.ts): one row per bin around the circle (an hour, a category, a date), one column per series.
import { propsFor } from "../carriers/table";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { describeRowsChart } from "../a11y/rows";
import { indexField } from "../polar/describe";

export const radialA11y = (data, xDataKey, series, angleType, table) => ({
  describe: () => ({
    ...describeRowsChart({
      kind: "Radial chart",
      unit: "bins",
      data,
      xKey: xDataKey,
      dates: angleType === "time",
      series: series.map((s) => ({ key: s.dataKey, label: s.label })),
    }),
    rowOf: (datum) => indexField(datum, "bin"),
  }),

  dataTable: propsFor(table, DATA_TABLE_ROLE)[0]
});
