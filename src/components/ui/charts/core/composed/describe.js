// A ComposedChart's description (core/a11y/describe.ts): one row per x, one column per bar, line, area or scatter series (a candlestick's
// close), in declaration order.
import { propsFor } from "../carriers/table";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { describeRowsChart } from "../a11y/rows";
import { namedSeries } from "../cartesian/describe";

export const composedA11y = (data, xDataKey, table) => ({
  describe: () => {
    const series = namedSeries(table, ["seriesBar", "line", "area", "patternArea", "scatter"]).map((s) => ({ key: s.dataKey, label: s.label }));
    const candles = propsFor(table, "candlestick").length > 0 ? [{ key: "close", label: "Close" }] : [];
    return describeRowsChart({
      kind: "Composed chart",
      unit: "points",
      data,
      xKey: xDataKey,
      xFormat: propsFor(table, "xAxis")[0]?.formatValue,
      series: [...series, ...candles],
    });
  },

  dataTable: propsFor(table, DATA_TABLE_ROLE)[0]
});
