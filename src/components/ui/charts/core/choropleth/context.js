// The choropleth's public context (`useChoropleth()`) from plain inputs: the data, the measured size, the margin, the projection options,
// the zoom transform, the reveal state and the hover store. `createChoroplethContext` keeps one object until an input changes, as React's
// memo did; `withHover` lays the hover store's and the ready gate's current state over it, for each reader. The controller
// (controller.ts) builds both; React provides the one at rest and lays the hover over it per reader (react/choropleth/context.tsx).
import { geoPath } from "d3-geo";
import { memoCell } from "../memo";
import { tooltipSetter } from "./hover-store";
import { makeProjection } from "./projection";

const EMPTY_COLLECTION = { features: [], type: "FeatureCollection" };

/** What `useChoropleth()` returns outside a chart: empty defaults. */
export const CHOROPLETH_CONTEXT_DEFAULT = {
  animationDuration: 0,
  containerRef: { current: null },
  featureCollection: EMPTY_COLLECTION,
  featurePaths: [],
  features: [],
  height: 0,
  hoveredFeatureIndex: null,
  innerHeight: 0,
  innerWidth: 0,
  isLoaded: false,
  margin: { bottom: 0, left: 0, right: 0, top: 0 },
  markerTooltip: null,
  pathGenerator: () => undefined,
  projectPoint: () => null,
  rawPathGenerator: () => null,
  revealEpoch: 0,
  setHoveredFeatureIndex: () => undefined,
  setTooltipData: () => undefined,
  tooltipData: null,
  unprojectPoint: () => null,
  width: 0,
};

/** One builder per chart, fed on every read: the hover slice is left at rest (`withHover` fills it per reader). */
export function createChoroplethContext() {
  const cell = memoCell();
  return (input) => {
    const { animationDuration, center, containerRef, data, enterTransition, hoverStore, ready, epoch, margin, scale, setHoveredFeatureIndex, size, transform, translate } = input;
    return cell([animationDuration, center, containerRef, data, enterTransition, hoverStore, ready, epoch, margin, scale, setHoveredFeatureIndex, size, transform, translate], () => {
      const bounds = { height: size.height - margin.top - margin.bottom, width: size.width - margin.left - margin.right, x: margin.left, y: margin.top };
      const projection = makeProjection(bounds, { center, k: transform.k, scale, translate, tx: transform.x, ty: transform.y });
      const path = geoPath(projection);
      const raw = geo => path(geo);
      const projectPoint = coords => {
        const p = projection(coords);
        return p && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [p[0], p[1]] : null;
      };
      let featurePaths = undefined;
      return {
        animationDuration,
        containerRef,
        enterTransition,
        featureCollection: data,
        get featurePaths() { return (featurePaths ??= data.features.map(raw)); },
        features: data.features,
        height: size.height,
        hoveredFeatureIndex: null,
        hoverStore,
        innerHeight: Math.max(0, bounds.height),
        innerWidth: Math.max(0, bounds.width),
        isLoaded: false,
        margin,
        markerTooltip: null,
        pathGenerator: (feature) => raw(feature) ?? undefined,
        projectPoint,
        readyStore: ready,
        rawPathGenerator: raw,
        revealEpoch: epoch,
        setHoveredFeatureIndex,
        setTooltipData: tooltipSetter(hoverStore),
        tooltipData: null,
        unprojectPoint: (point) => {
          const p = projection.invert?.(point);
          return p && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [p[0], p[1]] : null;
        },
        width: size.width,
      };
    });
  };
}

/** A reader's context: `ctx` with the hovered feature and tooltip the hover store holds now and the ready gate's flag (`loaded`); `ctx` itself outside a chart. */
export const withHover = (ctx, loaded) => {
  const store = ctx.hoverStore;
  if (!store) {return ctx;}
  return {
    ...ctx,
    hoveredFeatureIndex: store.hovered,
    isLoaded: loaded,
    markerTooltip: store.marker,
    setTooltipData: tooltipSetter(store),
    tooltipData: store.tooltip,
  };
};
