const DEFAULT_SKELETON_DATA_KEY = "value";
const DEFAULT_SKELETON_POINT_COUNT = 7;

/**
 * Placeholder series used while `status="loading"` and data is empty.
 * @internal
 */
export function generateChartSkeletonData(options = {}) {
  const dataKey = options.dataKey ?? DEFAULT_SKELETON_DATA_KEY;
  const pointCount = options.pointCount ?? DEFAULT_SKELETON_POINT_COUNT;
  const baseDate = options.baseDate ?? new Date("2025-01-01");
  return Array.from({ length: pointCount }, (_unused, index) => {
    const date = new Date(baseDate);
    date.setDate(baseDate.getDate() + index);
    return { date, [dataKey]: Math.round(110 + Math.sin(index * 1.15) * 36 + index * 9) };
  });
}

/** bklit generate-chart-skeleton-data.ts `generateChartSkeletonFromTarget`: rows mirror the target's dates and count with lower magnitudes for the y tween. */
export function generateChartSkeletonFromTarget(targetData, dataKey) {
  return targetData.map((row, index) => ({
    ...row,
    [dataKey]: Math.round(95 + Math.sin(index * 1.05) * 28 + index * 7),
  }));
}
