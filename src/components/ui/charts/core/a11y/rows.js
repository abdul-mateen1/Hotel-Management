// The description of a chart over data rows (core/a11y/describe.ts `describeSeries`) from what most families hold: the rows, the x key and
// its formatter, and the series' keys, labels and formatters. Dates and numbers along x read first to last; categories read highest and lowest.
import { describeSeries, headersFor, humanize, loadingDescription, numberField } from "./describe";

export const describeRowsChart = input => {
  if (input.loading === true) {
    return loadingDescription(input.kind);
  }
  const { data, xKey } = input;
  const xs = data.map((row) => row[xKey]);
  const header = headersFor(xs, input.xFormat, input.dates === true);
  const ordered = input.dates === true || xs.every((x) => x instanceof Date || typeof x === "number");
  return describeSeries({
    kind: input.kind,
    unit: input.unit,
    rows: data,
    headerLabel: input.xLabel ?? humanize(xKey),
    header: (row) => header(row[xKey]),
    order: ordered ? "sequence" : "categories",
    series: input.series.map((s) => ({ label: s.label ?? humanize(s.key), value: (row) => numberField(row, s.key), format: s.format, cell: s.cell })),
  });
};
