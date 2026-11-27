// Series / row model shared by the bar-family definition builder.
import { toNumber } from "../cartesian/domains";
import { propsFor } from "../carriers/table";

const DEFAULT_BAR_FILL = "var(--chart-line-primary)";
export const DEFAULT_GROUP_GAP = 4;
export const FADED_OPACITY = 0.3;

export function resolveBarSeries(table) {
  const out = [];
  for (const bar of propsFor(table, "bar")) {
    out.push({ kind: "bar", key: bar.dataKey, fill: bar.fill ?? DEFAULT_BAR_FILL, index: out.length, bar });
  }
  for (const sq of propsFor(table, "barSquares")) {
    out.push({ kind: "squares", key: sq.dataKey, fill: sq.fill ?? DEFAULT_BAR_FILL, index: out.length, squares: sq });
  }
  return out;
}

/** A row cell that is a number, else 0 (anything else is not a plotted value). */
export const numberOrZero = value => // oxlint-disable-next-line anti-slop/no-runtime-typeof -- rows are untyped user data; this is the one boundary parse.
typeof value === "number" ? value : 0;

/** One datum per (category, series), category-major so the entrance stagger can use `floor(i / seriesCount)`. */
export function buildBarData(data, xKey, series) {
  const out = [];
  for (const [index, row] of data.entries()) {
    const category = String(row[xKey]);
    for (const s of series) {
      out.push({ category, series: s.key, value: toNumber(row[s.key]), index, seriesIndex: s.index, source: row });
    }
  }
  return out;
}
