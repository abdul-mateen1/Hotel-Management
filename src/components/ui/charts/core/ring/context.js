// The ring chart's public context (`useRing()`, `useRingStable()`, `useRingHover()`) as plain values: the stable half (geometry after the fit,
// data, getters) built from the chart's model, the hover half over its source (polar/hover.ts). RingChart's controller (controller.ts) and
// RingProvider (React: react/ring/model.tsx) build it, RingCenter and a reader's children read it. Each builder holds its value as React's memoised hooks did.
import { memoCell } from "../memo";

export const RING_MISSING = "Ring components must be used within <RingChart>. Make sure <Ring>/<RingCenter> are children of a <RingChart>.";

/** RingChart's stable context: one builder per chart, fed on every input. */
export function createRingContext() {
  const cell = memoCell();
  return (input) => {
    const { data, size, strokeWidth, ringGap, baseInnerRadius, fit, startAngle, endAngle, enterTransition, enterStaggerScale, geometryScrubbing, containerRef, totalValue, getColor, getRingRadii } = input;
    return cell([baseInnerRadius, fit, size, data, endAngle, enterStaggerScale, enterTransition, geometryScrubbing, getColor, getRingRadii, ringGap, startAngle, strokeWidth, totalValue, containerRef], () => ({
      animationKey: 0, baseInnerRadius: baseInnerRadius * fit, center: size / 2, containerRef, data, endAngle,
      enterStaggerScale, enterTransition, geometryScrubbing, getColor, getRingRadii, isLoaded: true,
      ringGap: ringGap * fit, scrubRingLayers: null, size, startAngle, strokeWidth: strokeWidth * fit, totalValue,
    }));
  };
}

/** RingProvider's stable half of a caller's full value: rebuilt only when the ring geometry changes (data, size, radii, gap, total); the other
 * fields (refs, getters) change identity every render and must not churn the consumers. */
export function createRingProviderStable() {
  const cell = memoCell();
  return (value) => cell([value.data, value.size, value.baseInnerRadius, value.strokeWidth, value.ringGap, value.totalValue], () => {
    const { hoveredIndex: _hoveredIndex, setHoveredIndex: _setHoveredIndex, ...stable } = value;
    return { ...stable, scrubRingLayers: undefined };
  });
}

/** Everything `useRing()` returns: the stable half with the hover's. */
export const ringContextValue = (stable, hover) => ({
  ...stable,
  ...hover
});
