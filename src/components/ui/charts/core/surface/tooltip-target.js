import { sameValue } from "../guards";
import { writable } from "../store";

const POINT_FIELDS = ["key", "datumIndex", "datum", "x", "y", "yValue", "xValue"];

const samePoint = (p, q) => p === q || POINT_FIELDS.every((field) => p[field] === q[field]);

const samePoints = (a, b) => a === b || (a.length === b.length && a.every((p, i) => samePoint(p, b[i])));

const samePrimary = (a, b) => a.primaryPoint?.key === b.primaryPoint?.key && a.primaryPoint?.datumIndex === b.primaryPoint?.datumIndex;

/** The default equality: same element, pin, primary point and points. */
const sameTarget = (a, b) => a.element === b.element && a.pinned === b.pinned && samePrimary(a, b) && samePoints(a.points, b.points);

/** Opt-in equality for bodies that depend only on the hovered x and per-series values (bar, composed): moving between bars of one category changes the primary point
 * but not what the body shows. Same host element, same x, same series values (any order). */
export const sameCategoryTarget = (a, b) => {
  if (a.element !== b.element || a.pinned !== b.pinned || a.points.length !== b.points.length) {
    return false;
  }
  return a.points.every((p) => b.points.some((q) => q.key === p.key && sameValue(q.xValue, p.xValue) && sameValue(q.yValue, p.yValue) && q.datum === p.datum));
};

export const tooltipTargetStore = (equal = sameTarget) => {
  const store = writable(null);
  let reported = null;
  return {
    get: store.get,
    subscribe: store.subscribe,
    onChange: (next) => {
      if (next === reported || (next !== null && reported !== null && equal(next, reported))) {
        return;
      }
      reported = next;
      if (next === null) {
        store.set(null);
        return;
      }
      const { element, ...body } = next;
      store.set({ element, body });
    },
  };
};
