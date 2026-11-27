// The polar families' descriptions (core/a11y/describe.ts): a pie's slices with their shares, a ring chart's rings with their progress
// toward their maximums, a radar's metrics as rows and its series as columns.
import { propsFor } from "../carriers/table";
import { isRecord } from "../guards";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { describeParts, describeSeries, formatNumber, listOf } from "../a11y/describe";

/** A focused datum's index field (`sliceIndex`, `ringIndex`), else -1. */
export const indexField = (datum, key) => {
  const v = isRecord(datum) ? datum[key] : undefined;
  return typeof v === "number" ? v : -1;
};

const dataTableOf = table => propsFor(table, DATA_TABLE_ROLE)[0];

export const pieA11y = (data, donut, table) => ({
  describe: () => ({
    ...describeParts({ kind: donut ? "Donut chart" : "Pie chart", unit: "slices", items: data, headerLabel: "Slice", label: (d) => d.label, value: (d) => d.value, share: true }),
    rowOf: (datum) => indexField(datum, "sliceIndex"),
  }),

  dataTable: dataTableOf(table)
});

const percent = /* @__PURE__ */ new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

export const ringA11y = (data, table) => ({
  describe: () => {
    const progress = d => (d.maxValue > 0 ? percent.format(d.value / d.maxValue) : "");
    const out = describeParts({
      kind: "Ring chart",
      unit: "rings",
      items: data,
      headerLabel: "Ring",
      label: (d) => d.label,
      value: (d) => d.value,
      extra: [
        { label: "Maximum", numeric: true, cell: (d) => formatNumber(d.maxValue) },
        { label: "Progress", numeric: true, cell: progress },
      ],
    });
    const summary = `Ring chart, ${data.length} rings: ${listOf(data.map((d) => `${d.label} ${formatNumber(d.value)} of ${formatNumber(d.maxValue)} (${progress(d)})`), 4)}.`;
    return { ...out, summary, rowOf: (datum) => indexField(datum, "ringIndex") };
  },

  dataTable: dataTableOf(table)
});

export const radarA11y = (data, metrics, table) => ({
  describe: () => {
    const out = describeSeries({
      kind: "Radar chart",
      unit: "metrics",
      rows: metrics,
      headerLabel: "Metric",
      header: (m) => m.label,
      order: "categories",
      series: data.map((s) => ({ label: s.label, value: (m) => s.values[m.key] ?? null })),
    });
    return { ...out, rowOf: (datum) => (isRecord(datum) && typeof datum.metric === "string" && datum.series !== -1 ? metrics.findIndex((m) => m.key === datum.metric) : -1) };
  },

  dataTable: dataTableOf(table)
});
