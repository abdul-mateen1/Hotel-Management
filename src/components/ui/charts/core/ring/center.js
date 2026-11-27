/** What RingCenter shows for `hoveredIndex`. */
export const ringCenterOf = (stable, hoveredIndex) => ({
  hoveredData: hoveredIndex === null ? undefined : stable.data[hoveredIndex],
  innerRadius: stable.baseInnerRadius,
  totalValue: stable.totalValue
});
