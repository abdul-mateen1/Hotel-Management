// Linked charts: every chart that names the same `syncId` joins one group, which holds what they share as semantic values, never
// pixels (TanStack's "coordinate views by values"): the cursor (the focused time), the x window (a ChartBrush's range or a ChartZoom's
// window) and, for small multiples (`syncY`), the union of the members' y extents. Each chart maps them through its own scales.
// Pointer-rate state (the cursor, a zoom preview) is written to the other charts' hosts, never through a framework.
import { writable } from "../store";

const unionOf = extents => {
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (const [a, b] of extents.values()) {
    lo = Math.min(lo, a);
    hi = Math.max(hi, b);
  }
  return Number.isFinite(lo) && Number.isFinite(hi) ? [lo, hi] : null;
};

function createLinkGroup(id) {
  const extents = new Map();
  let union = null;
  const listeners = new Set();
  let queued = false;
  const notify = () => {
    if (queued) {
      return;
    }
    queued = true;
    queueMicrotask(() => {
      queued = false;
      for (const listener of [...listeners]) {
        listener();
      }
    });
  };
  return {
    id,
    cursor: writable(null),
    window: writable(null),
    setExtent(member, extent) {
      const known = extents.get(member);
      if (extent === null) {
        if (!known) {
          return;
        }
        extents.delete(member);
      } else if (known?.[0] === extent[0] && known[1] === extent[1]) {
        return;
      } else {
        extents.set(member, extent);
      }
      const next = unionOf(extents);
      if (next?.[0] === union?.[0] && next?.[1] === union?.[1]) {
        return;
      }
      union = next;
      notify();
    },
    extent: {
      get: () => union,
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
  };
}

// Built on first use (no module-scope work): a page holds a handful of ids, each a few closures, so groups are kept.
let groups;

/** The group of `id`, created on first use. */
export function linkGroup(id) {
  groups ??= new Map();
  let group = groups.get(id);
  if (!group) {
    group = createLinkGroup(id);
    groups.set(id, group);
  }
  return group;
}

/** A group nobody else joins: a chart without a `syncId` keeps its ChartZoom window in one, so one path serves both. */
export const privateLinkGroup = () => createLinkGroup("");
