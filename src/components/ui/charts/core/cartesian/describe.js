// A LineChart's or AreaChart's description (core/a11y/describe.ts): one row per date, one column per series, the series named and the dates
// formatted as the chart shows them (its XAxis `formatValue`, else fitted to the span), the values as the tooltip writes them.
import { propsFor } from "../carriers/table";
import { describeSeries, headersFor, humanize, loadingDescription, numberField } from "../a11y/describe";

/** The value series a cartesian chart draws, in declaration order, each key once. */
export const namedSeries = (table, roles) => {
  const seen = new Set();
  const out = [];
  for (const role of roles) {
    for (const s of propsFor(table, role)) {
      if (typeof s.dataKey === "string" && !seen.has(s.dataKey)) {
        seen.add(s.dataKey);
        out.push(s);
      }
    }
  }
  return out;
};

export const describeCartesian = input => {
  const { kind, data, xDataKey, table } = input;
  if (input.loading) {
    return loadingDescription(kind);
  }
  const series = namedSeries(table, input.roles ?? ["line", "area", "patternArea", "profitLossLine"]);
  const xAxis = propsFor(table, input.xRole ?? "xAxis")[0];
  const xs = data.map((row) => row[xDataKey]);
  const header = headersFor(xs, xAxis?.formatValue, input.dates ?? true);
  return describeSeries({
    kind,
    unit: input.unit ?? "points",
    rows: data,
    headerLabel: humanize(xDataKey),
    header: (row) => header(row[xDataKey]),
    series: series.map((s) => ({ label: s.label ?? humanize(s.dataKey), value: (row) => numberField(row, s.dataKey), format: input.format })),
  });
};
