// The sunburst's two contexts, built from plain inputs: the stable value (`useSunburstStable`: arcs, focus, `zoomTo`) and the hover store
// behind `useSunburstHover`, plus what the breadcrumb and hint leaves derive from them. React: react/sunburst/context.ts provides them.
import { writable } from "../store";

export const createSunburstHoverStore = () => {
  const index = writable(null);
  return {
    arcs: { current: [] },
    commit: index.set,
    get: index.get,
    request: { current: () => undefined },
    subscribe: index.subscribe,
  };
};

/** Id of the arc the store holds, if any. */
export const hoveredArcId = store => {
  const index = store.get();
  return index === null ? null : (store.arcs.current[index]?.id ?? null);
};

/** `useSunburstHover()` for the store's `hoveredArcIndex`: the setters go through the root's latest request handler. */
export const sunburstHoverValue = (store, hoveredArcIndex) => {
  const hoveredArc = hoveredArcIndex === null ? null : (store.arcs.current[hoveredArcIndex] ?? null);
  return {
    hoveredArc,
    hoveredArcIndex,
    setHoveredArc: (arc) => { store.request.current(arc === null ? null : arc.arcIndex); },
    setHoveredArcIndex: (index) => { store.request.current(index); },
  };
};

/** `useSunburstStable()`, or null when there is no focus (the chart renders nothing). */
export const sunburstStableValue = (
  {
    data,
    model,
    focus,
    focusId,
    size,
    zoomTo
  }
) => focus === undefined ? null : { arcs: model.arcs, data, focus, focusById: model.focusById, focusId, maxDepth: model.maxDepth, rootId: model.rootId, size, zoomTo };

/** The drill-down trail, root first (`useSunburstBreadcrumbItems`): the root crumb is labelled with the root's name. */
export const breadcrumbItemsOf = (focus, focusById, rootId, rootName) => {
  const crumbs = [];
  let cur = focus;
  while (cur) {
    crumbs.unshift(cur);
    cur = cur.parentId === null ? undefined : focusById.get(cur.parentId);
  }
  return crumbs.map((crumb, index) => ({
    id: crumb.id,
    isCurrent: index === crumbs.length - 1,
    label: crumb.id === rootId ? rootName : crumb.name,
  }));
};

/** `SunburstHint`'s default text: the hovered path, or the zoom instructions. */
export const hintTextFor = (hoveredArc, focus) => {
  if (hoveredArc) {
    return hoveredArc.trail.join("  ›  ");
  }
  return focus.depth === 0 ? "Click a segment to zoom in · hover to inspect" : "Click the center to zoom out";
};
