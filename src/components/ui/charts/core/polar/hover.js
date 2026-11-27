import { readHoverIndex, writeHoverIndex } from "../host-write";
import { writable } from "../store";
import { TAU } from "./tau";

/** A hover source holding `initial`; `setHovered` notifies only on a change. */
export const createHoverSource = (initial = null) => {
  const store = writable(initial);
  return { getHovered: store.get, setHovered: store.set, subscribe: store.subscribe };
};

/** The public `{ hoveredIndex, setHoveredIndex }` over a source (`hoveredIndex` its current value). */
export const polarHoverValue = (source, hoveredIndex) => ({
  hoveredIndex,
  setHoveredIndex: (index) => { source.setHovered(index); }
});

/** Mirrors the source's index onto `host` as `data-hover` (static CSS keys off it), now and on every change; `null` while disabled and for an
 * index at or past `maxIndex`. `onChange` runs right after the write (same task, before paint) so a spring driver can retarget from live state.
 * Returns the unsubscribe. */
// oxlint-disable-next-line max-params -- the pie and ring charts' positional hook signature, carried through
export function watchHostHover(source, host, enabled, maxIndex, onChange) {
  let last = null;
  const apply = () => {
    const el = host();
    if (!el) { return; }
    const raw = enabled ? source.getHovered() : null;
    const index = raw === null || raw >= maxIndex ? null : raw;
    if (index === last) { return; }
    const previous = readHoverIndex(el);
    last = index;
    writeHoverIndex(el, index);
    onChange?.(el, previous, index);
  };
  apply();
  return source.subscribe(apply);
}

/** A source no hover ever reaches (PieCenterShell's centre). */
export const INERT_HOVER = { getHovered: () => null, setHovered: () => undefined, subscribe: () => () => undefined };

export const createPolarHover = indexOf => {
  const source = createHoverSource();
  let props = {};
  return {
    source,
    update: (next) => { props = next; },
    control: (hoveredIndex) => {
      if (hoveredIndex !== undefined) { source.setHovered(hoveredIndex); }
    },
    focusChange: (point) => {
      const next = point === null ? null : indexOf(point.datum);
      if (props.hoveredIndex === undefined) { source.setHovered(next); }
      props.onHoverChange?.(next);
    },
  };
};

export const createBridgedHover = initial => {
  const source = createHoverSource(initial);
  return {
    source,
    sync: (index) => { source.setHovered(index); },
    listen: (setHovered) => source.subscribe(() => { setHovered(source.getHovered()); }),
  };
};

const EDGE_EPSILON = 1e-9;

const insideSector = (target, radius, angle) => {
  if (radius < target.innerRadius || radius > target.outerRadius) { return false; }
  // The apex belongs to every sector (each painted path runs through it); the angle there is undefined.
  if (radius < EDGE_EPSILON) { return true; }
  const sweep = target.endAngle - target.startAngle;
  if (sweep >= TAU) { return true; }
  const wrapped = (((angle - target.startAngle) % TAU) + TAU) % TAU;
  // A pointer on a shared edge counts as inside both neighbours (SVG fill hit-testing is edge-inclusive); float noise must not decide.
  const offset = wrapped > TAU - EDGE_EPSILON ? 0 : wrapped;
  return offset <= sweep + EDGE_EPSILON;
};

export const createAnnularFocus = options => {
  const { center, targets, indexOf, focusable, navigable, scaleOf, hovered } = options;
  // The engine passes the same `points` array until the scene changes: bucket once per array, so a move does not filter every point.
  let bucketed = null;
  let buckets = new Map();
  const ofIndex = (points, index) => {
    if (bucketed !== points) {
      buckets = new Map();
      for (const point of points) {
        if (!focusable(point)) { continue; }
        const key = indexOf(point.datum);
        const bucket = buckets.get(key);
        if (bucket) { bucket.push(point); } else { buckets.set(key, [point]); }
      }
      bucketed = points;
    }
    return buckets.get(index)?.slice() ?? [];
  };
  // Later targets paint on top; test them first.
  const reversed = targets.toReversed();
  return {
    group: (points, { point }) => ofIndex(points, indexOf(point.datum)),
    navigation: (points) => points.filter(navigable).toSorted((left, right) => indexOf(left.datum) - indexOf(right.datum)),
    resolve: (points, { x, y }) => {
      const dx = x - center;
      const dy = y - center;
      const radius = Math.hypot(dx, dy);
      const angle = Math.atan2(dx, -dy);
      const current = hovered?.() ?? null;
      for (const target of reversed) {
        const scale = scaleOf ? scaleOf(target.index, current) : 1;
        const scaled = scale === 1 ? target : { ...target, innerRadius: target.innerRadius * scale, outerRadius: target.outerRadius * scale };
        if (insideSector(scaled, radius, angle)) { return ofIndex(points, target.index); }
      }
      return [];
    },
  };
};
