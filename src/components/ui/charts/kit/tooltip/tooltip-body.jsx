import { intFmt, weekdayDateFmt } from "../../core/format";
import { MarkerTooltipContent, TooltipContent } from "./tooltip-primitives";
import { rangeRowValue } from "../../core/tooltip/range-rows";
export { seriesLabels } from "../../core/tooltip/series-labels";


/** A series' name in its tooltip row: its `label`, else its `dataKey`. Every family's default rows name a series with it. */
export const seriesLabel = series => series.label ?? series.dataKey;

/** One row per series: the native `group-x` focus already yields one point per `z` group (the series' dataKey).
 * `labels` names the rows and `order` (dataKeys) sorts them; both are keyed by the group, not the shown label. */
export const tooltipRows = (points, format, colors, labels, order, ranges) => {
  const seen = new Set();
  const rows = [];
  for (const p of points) {
    const key = String(p.group ?? p.groupLabel);
    if (!seen.has(key)) {
      seen.add(key);
      const raw = Number(p.yValue);
      const color = colors?.[key];
      rows.push({
        key,
        row: { color: typeof color === "function" ? color(raw) : (color ?? p.color), label: labels?.[key] ?? key, value: rangeRowValue(ranges?.[key], p.datum, format, key) ?? (format === undefined ? intFmt(raw) : format(raw, key)) },
      });
    }
  }
  const sorted = order === undefined ? rows : rows.toSorted((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  return sorted.map((r) => r.row);
};

/** The markers on `date`'s calendar day, as `useActiveMarkers` matches them. */
const markersOn = (markers, date) => {
  if (markers === undefined) {
    return [];
  }
  const day = date.toDateString();
  return markers.filter((m) => m.date.toDateString() === day);
};

const NO_DISMISS = () => undefined;

/** The body of the native tooltip; `pinned` / `dismiss` are the native body context's (ChartTooltip `pinnable`). */
export const BklitTooltipBody = (
  {
    points,
    options,
    pinned = false,
    dismiss = NO_DISMISS
  }
) => {
  if (points.length === 0) {
    return null;
  }
  const [primary] = points;
  const date = primary.xValue instanceof Date ? primary.xValue : new Date(primary.xValue);
  const sorted = tooltipRows(points, options.format, options.colors, options.labels, options.order, options.ranges);
  const rows = options.rows === undefined ? sorted : options.rows(sorted, primary);
  if (options.content !== undefined) {
    return options.content({ point: primary, rows, pinned, dismiss });
  }
  // Accepted divergence: bklit shows ChartMarkers' titles only when the author renders `useActiveMarkers` + `MarkerTooltipContent` as ChartTooltip children
  // (docs markers.md "Marker details in the tooltip"); a chart without children lists them here, so a plain <ChartMarkers items /> + <ChartTooltip /> shows
  // the events, as markers.md's overview promises. Children replace it, so the bklit composition renders once.
  const active = options.footer === undefined ? markersOn(options.markers, date) : [];
  return (
    <TooltipContent className={options.className} rows={rows} title={options.title === undefined ? weekdayDateFmt.format(date) : options.title(date)}>
      {options.footer ?? (active.length > 0 ? <MarkerTooltipContent markers={active} /> : null)}
    </TooltipContent>
  );
};

/** Adapts bklit's `<ChartTooltip rows content>` signatures (data row + index) to the body options (native ChartPoint);
 * `order` / `colors` / `labels` / `markers` come from the chart's series and children. */
export const bklitTooltipOptions = (tooltip, data, base) => {
  const { rows, content, className, children } = tooltip ?? {};
  // SAFETY: bklit tooltips are authored over data rows, and a point's datum is the row it was built from.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
  const rowOf = point => point.datum;
  return {
    ...base,
    className,
    footer: children,
    rows: rows === undefined ? undefined : (_rows, point) => rows(rowOf(point)),
    content: content === undefined ? undefined : ({ point, pinned, dismiss }) => content({ point: rowOf(point), index: data.indexOf(rowOf(point)), pinned, dismiss }),
  };
};
