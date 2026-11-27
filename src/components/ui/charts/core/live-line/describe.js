// A LiveLineChart's description (core/a11y/describe.ts): the samples in the visible window, newest last, their times and values in the
// chart's own formats (LiveXAxis `formatTime`, LiveLine `formatValue`); the summary leads with the latest value.
import { propsFor } from "../carriers/table";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { describeSeries, rangeText } from "../a11y/describe";

export const liveLineA11y = (
  {
    data,
    value,
    windowSecs,
    label,
    formatValue,
    formatTime,
    table
  }
) => ({
  describe: () => {
    const latest = data.at(-1)?.time ?? 0;
    const shown = data.filter((p) => p.time >= latest - windowSecs);
    const name = label ?? "Value";
    const out = describeSeries({
      kind: "Live line chart",
      unit: "samples",
      rows: shown,
      headerLabel: "Time",
      header: (p) => formatTime(p.time),
      series: [{ label: name, value: (p) => p.value, format: formatValue }],
    });
    const range = rangeText(shown.map((p) => p.value), formatValue);
    const summary = `Live line chart, ${name} now ${formatValue(value)}${range === "" ? "" : `; over the last ${windowSecs} seconds ${range}`}.`;
    return { ...out, summary };
  },

  dataTable: propsFor(table, DATA_TABLE_ROLE)[0]
});
