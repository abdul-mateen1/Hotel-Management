export const RADAR_VALUE_MAX = 100;

export const seriesRows = (datum, index, metrics) => metrics.map((metric) => ({
  label: metric.label,
  metric: metric.key,
  series: index,
  value: Math.max(0, Math.min(RADAR_VALUE_MAX, datum.values[metric.key] ?? 0)),
}));

/** One closed ring per level: a constant radius at every metric angle. */
export const ringRows = (level, levels, metrics) => metrics.map((metric, i) => ({
  // bklit: vertex i sits at -(i * step + step / 2) degrees.
  angle: 360 - ((i * 360) / metrics.length + 180 / metrics.length),
  label: metric.label,
  metric: metric.key,
  series: -1,
  value: ((level + 1) * RADAR_VALUE_MAX) / levels,
}));

export const metricRows = (metrics, value) => metrics.map((metric) => ({ label: metric.label, metric: metric.key, series: -1, value }));
