// Keyboard order for the sunburst: native pointer resolution is kept and only the navigation order is supplied, centre disc (when drilled in)
// then arcs in tree order (depth-first, siblings clockwise), which is bklit's arc index order.
import { findNearestPoint } from "@tanstack/charts";

const createSunburstFocus = options => {
  // Hit-testable points per scene: the sectors drawn in this view, and the hub only when it is drawn (drilled in). At the root the hub
  // is a hair-thin disc at the centre whose point would win the nearest-point race over the ring-1 sector the centre belongs to (bklit has no disc there).
  const hittable = new WeakMap();
  return {
    group: (_points, context) => [context.point],
    navigation: (points) =>
      points
        .flatMap((point) => {
          const rank = options.orderOf(point.datum);
          return rank === undefined ? [] : [{ point, rank }];
        })
        .toSorted((left, right) => left.rank - right.rank)
        .map(({ point }) => point),
    // Hit-tests the latest scene without the presented `points`: findNearestPoint's `allowed` set would reject the tween-time points, so the
    // renderer's own re-resolve after each render/publish (and its clear on leave) works natively through a zoom.
    resolve: (_points, { x, y, maxDistance }) => {
      const scene = options.scene();
      if (scene === null) {
        return [];
      }
      const held = options.heldAt(x, y);
      if (held !== undefined) {
        return held === null ? [] : [held];
      }
      let allowed = hittable.get(scene);
      if (allowed === undefined) {
        allowed = scene.points.filter((point) => options.orderOf(point.datum) !== undefined);
        hittable.set(scene, allowed);
      }
      const point = findNearestPoint(scene, x, y, maxDistance, allowed) ?? options.exactAt(x, y);
      return point === null || !options.entered(point.datum) ? [] : [point];
    },
  };
};

export { createSunburstFocus };
