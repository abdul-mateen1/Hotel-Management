// bklit `useBarDepthEntries` (bar-depth.tsx:380-519) on the public chart context: the same geometry the native depth marks use
// (geometry.ts depthEntry), for consumers drawing their own layers aligned with the bars. React: react/bar/depth-entries.ts.
import { propsFor } from "../carriers/table";
import { depthEntry } from "./geometry";
import { numberOrZero } from "./model";

/** The first `<BarDepthProvider>` child's options. */
export const barDepthConfigOf = table => {
  const provider = propsFor(table, "barDepthProvider").at(0);
  return { segmentsAccessor: provider?.segmentsAccessor, minBarHeight: provider?.minBarHeight };
};

/** One entry per row of `dataKey` with a drawable bar; `activeIndex` marks one row active. */
export function barDepthEntries(scales, config, dataKey, activeIndex) {
  const { data, barScale, bandWidth, yScale, innerHeight, innerWidth, barXAccessor } = scales;
  const { segmentsAccessor, minBarHeight = 0 } = config;
  if (barScale === undefined || bandWidth === undefined || bandWidth === 0 || barXAccessor === undefined) {
    return [];
  }
  const zeroY = yScale(0);
  const step = barScale.step();
  return data.flatMap((datum, dataIndex) => {
    const segments = segmentsAccessor?.(datum)?.filter((seg) => seg.value > 0) ?? [];
    const segmentTotal = segments.reduce((sum, seg) => sum + seg.value, 0);
    const raw = datum[dataKey];
    const value = segments.length > 0 ? segmentTotal : numberOrZero(raw);
    const label = barXAccessor(datum);
    const top = segments.at(-1);
    const hasTop = top !== undefined && segmentTotal > 0;
    const entry = depthEntry({
      index: dataIndex,
      label,
      value,
      bandX: barScale(label) ?? 0,
      bandWidth,
      step,
      innerWidth,
      plotLeft: 0,
      baselineY: zeroY,
      // d3 returns undefined for a NaN input.
      valueY: Number.isNaN(value) ? innerHeight : yScale(value),
      minBarHeight,
      topSegmentFraction: hasTop ? top.value / segmentTotal : undefined,
    });
    if (!entry) {
      return [];
    }
    const { index, ...geometry } = entry;
    return [{ ...geometry, dataIndex: index, datum, isActive: activeIndex !== undefined && dataIndex === activeIndex }];
  });
}
