// The y scales of the cartesian definition: one per axis id, the primary one under `y`, the others under `y:<id>`.
import { scaleLinear } from "../scales";
import { DEFAULT_Y_AXIS_ID } from "./series";
import { gridLineStyle } from "./grid-guides";

/** `formatLargeNumbers`: thousands as `k` with one decimal where it is needed (1500 is "1.5k", 2000 is "2k").
 * Accepted divergence: bklit rounds to whole thousands (`(v / 1000).toFixed(0)`), which labels a 0-3000 axis "0, 500, 1k, 2k, 2k, 3k". */
export const formatTick = (value, large) => large && Math.abs(value) >= 1000 ? `${Math.round(value / 100) / 10}k` : String(value);

const axisIdOf = config => (config.yAxisId === undefined ? DEFAULT_Y_AXIS_ID : String(config.yAxisId));

/** The YAxis carrier of the default (left) axis id, if any. */
export const primaryYAxis = yAxes => yAxes.find((a) => axisIdOf(a) === DEFAULT_Y_AXIS_ID);

function placementOf(config, isPrimary) {
  if (!isPrimary) {
    return { channel: "y", side: config?.orientation ?? "right" };
  }
  return config?.orientation ? { side: config.orientation } : {};
}

function axisOptionOf(config, tick) {
  if (!config) {
    return { line: false, ticks: tick, tickLabels: false };
  }
  const large = config.formatLargeNumbers !== false;
  const format = v => (config.formatValue ? config.formatValue(v) : formatTick(v, large));
  // bklit y-axis.tsx:106-142 draws every scale tick, no collision test: keep all labels.
  return { line: false, ticks: { ...tick, format }, tickLabels: { fontSize: 12, opacity: 1, thin: false } };
}

function yScaleOption(args, id) {
  const config = args.yAxes.find((a) => axisIdOf(a) === id);
  const domain = args.yDomains.get(id) ?? [0, 100];
  const isPrimary = id === DEFAULT_Y_AXIS_ID;
  const tick = { count: isPrimary ? args.rowGuides.count : (config?.numTicks ?? 5), size: 0 };
  return {
    scale: scaleLinear().domain([...domain]),
    grid: isPrimary && args.rowGuides.native && args.grid ? gridLineStyle(args.grid) : false,
    axis: axisOptionOf(config, tick),
    ...placementOf(config, isPrimary),
  };
}

export function buildYScales(args) {
  const secondary = {};
  let primary;
  for (const id of args.yDomains.keys()) {
    if (id === DEFAULT_Y_AXIS_ID) {
      primary = yScaleOption(args, id);
    } else {
      secondary[`y:${id}`] = yScaleOption(args, id);
    }
  }
  return { ...secondary, y: primary ?? { scale: scaleLinear().domain([0, 100]), axis: false } };
}
