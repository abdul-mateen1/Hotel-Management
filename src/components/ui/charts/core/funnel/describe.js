import { describeParts } from "../a11y/describe";
import { indexField } from "../polar/describe";

export const funnelA11y = (data, formatValue, formatPercentage, dataTable) => ({
  describe: () => {
    const first = data[0]?.value ?? 0;
    const pct = s => (first > 0 ? formatPercentage((s.value / first) * 100) : "");
    const shown = s => s.displayValue ?? formatValue(s.value);
    const out = describeParts({
      kind: "Funnel chart",
      unit: "stages",
      items: data,
      headerLabel: "Stage",
      label: (s) => s.label,
      value: (s) => s.value,
      format: formatValue,
      order: "sequence",
      extra: [{ label: "Of first stage", numeric: true, cell: pct }],
    });
    const last = data.at(-1);
    const rows = out.rows.map((row, i) => ({ ...row, cells: [shown(data[i]), ...row.cells.slice(1)] }));
    const summary =
      data.length === 0 || last === undefined
        ? out.summary
        : `Funnel chart, ${data.length} stages from ${data[0].label} ${shown(data[0])} to ${last.label} ${shown(last)} (${pct(last)} of the first).`;
    return { ...out, rows, summary, rowOf: (datum) => indexField(datum, "stage") };
  },

  dataTable
});
