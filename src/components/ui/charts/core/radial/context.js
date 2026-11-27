// The radial chart's public context (`useRadialChart()`, bklit-ui's RadialChartContextValue), RadialCenter's state and RadialLegend's items,
// as plain values built from the controller's shell and hover. Every framework's hooks and views read them.
import { intFmt } from "../format";
import { radialNumberAt, radialSeriesColor } from "./series";
import { seriesTextColor } from "../theme";

export const RADIAL_MISSING = "useRadialChart must be used within a <RadialChart> component.";

/** RadialCenter's state for the hovered bin (or at rest). */
export const radialCenterState = (shell, hoveredIndex) => {
  const datum = hoveredIndex === null ? null : (shell.data[hoveredIndex] ?? null);
  const values = {};
  for (const s of shell.series) {
    values[s.dataKey] = radialNumberAt(datum, s.dataKey) ?? 0;
  }
  const rawLabel = datum?.[shell.xDataKey];
  return {
    // SAFETY: a datum is a plain record of the chart's data (readonly to the chart, handed back as the reader's own).
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
    datum: datum,
    index: hoveredIndex,
    isFuture: hoveredIndex === null ? false : Boolean(shell.futureBins[hoveredIndex]),
    label: rawLabel === undefined || datum === null ? null : String(rawLabel),
    totals: shell.totals,
    values,
  };
};

/** The default centre's value: the hovered bin's sum, else the sum of the totals. */
export const radialCenterValue = state => Object.values(state.datum ? state.values : state.totals).reduce((sum, v) => sum + v, 0);

/** RadialLegend's items: one per series, its total formatted. */
export const radialLegendItems = (shell, props) => {
  const format = props.formatValue ?? intFmt;
  const show = props.showValues ?? true;
  return shell.series.map((s, i) => {
    const value = shell.totals[s.dataKey] ?? 0;
    return { label: s.label ?? s.dataKey, value, color: radialSeriesColor(s, i), textColor: seriesTextColor(radialSeriesColor(s, i)), text: show ? format(value) : "", emphasize: s.emphasize === true };
  });
};

/** The legend row's classes (bklit-ui's: a centred, wrapping row below the chart). */
export const RADIAL_LEGEND_CLASS = "legend-container bk-legend bkm-rd-legend";
