// The pie's public context (`usePie()`, `usePieStable()`, `usePieHover()`) as plain values: the stable half (geometry, data, getters) built from
// the chart's model, the hover half over its source (polar/hover.ts). PieChart and PieProvider provide it (React: react/pie/model.tsx), PieCenter
// and a reader's children read it. Each builder holds its value as React's memoised hooks did, so it keeps its identity until a field changes.
import { memoCell } from "../memo";

export const PIE_MISSING = "Pie components must be used within <PieChart>.";

/** PieChart's stable context: one builder per chart, fed on every input. */
export function createPieContext() {
  const cell = memoCell();
  return (input) => {
    const { data, arcs, size, innerRadius, padAngle, cornerRadius, hoverOffset, enterTransition, enterStaggerScale, geometryScrubbing, containerRef, totalValue, getColor, getFill, isLoaded } = input;
    const center = size / 2;
    return cell([isLoaded, arcs, center, containerRef, cornerRadius, data, enterStaggerScale, enterTransition, geometryScrubbing, getColor, getFill, hoverOffset, innerRadius, padAngle, size, totalValue], () => ({
      animationKey: 0, arcs, center, containerRef, cornerRadius, data, enterStaggerScale, enterTransition, geometryScrubbing,
      getColor, getFill, hoverOffset, innerRadius, outerRadius: center - hoverOffset, padAngle,
      isLoaded, scrubSlicePaths: null, size, totalValue,
    }));
  };
}

/** PieProvider's stable half of a caller's full value: rebuilt only when the geometry changes (data, arcs, size, inner radius, total), since the
 * getters and refs a caller passes are new on every render and must not churn the consumers. */
export function createPieProviderStable() {
  const cell = memoCell();
  return (value) => cell([value.data, value.arcs, value.size, value.innerRadius, value.totalValue], () => {
    const { hoveredIndex: _hoveredIndex, setHoveredIndex: _setHoveredIndex, ...stable } = value;
    return stable;
  });
}

/** Everything `usePie()` returns: the stable half with the hover's. */
export const pieContextValue = (stable, hover) => ({
  ...stable,
  ...hover
});
