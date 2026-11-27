/** Skeleton columns mirror the target with zeroed counts. */
export const heatmapSkeletonColumns = target => target.map((column) => ({
  bin: column.bin,
  bins: column.bins.map((bin) => ({ bin: bin.bin, count: 0, date: bin.date })),
}));

/** The loading state's x domain as the chart's own (mutable) pair. */
export const heatmapLoadingXDomain = xDomain => xDomain === undefined ? undefined : [xDomain[0], xDomain[1]];
