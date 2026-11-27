export function barFocusStrategy(input) {
  const { categories, horizontal } = input;
  const categoryOf = point => String(horizontal ? point.yValue : point.xValue);
  const crossOf = point => (horizontal ? point.x : point.y);
  const along = point => (horizontal ? point.y : point.x);
  const byAlong = (a, b) => along(a) - along(b) || crossOf(a) - crossOf(b);
  let cachedPoints = null;
  let columns = new Map();
  const columnsFor = points => {
    if (points === cachedPoints) {
      return columns;
    }
    const candidates = new Map();
    for (const point of points) {
      const category = categoryOf(point);
      const list = candidates.get(category);
      if (list === undefined) {
        candidates.set(category, [point]);
      } else {
        list.push(point);
      }
    }
    columns = new Map();
    for (const [category, list] of candidates) {
      let primary = list[0];
      const firstOfGroup = new Map();
      for (const candidate of list) {
        if (byAlong(candidate, primary) < 0) {
          primary = candidate;
        }
        const key = String(candidate.group);
        if (!firstOfGroup.has(key)) {
          firstOfGroup.set(key, candidate);
        }
      }
      const sorted = [...firstOfGroup.values()].toSorted(byAlong);
      columns.set(category, { sorted, resolved: [primary, ...sorted.filter((p) => String(p.group) !== String(primary.group))] });
    }
    cachedPoints = points;
    return columns;
  };
  // A point's own group list: the point first, then one point per other series group (first in input order), sorted.
  const group = (points, point) => {
    const column = columnsFor(points).get(categoryOf(point));
    if (column === undefined) {
      return [point];
    }
    const own = String(point.group);
    return [point, ...column.sorted.filter((p) => String(p.group) !== own)];
  };
  return {
    resolve(points, { x, y }) {
      const plot = input.plot();
      const count = categories.length;
      if (count === 0 || plot.width <= 0 || plot.height <= 0) {
        return [];
      }
      const px = x - plot.left;
      const py = y - plot.top;
      if (px < 0 || py < 0 || px > plot.width || py > plot.height) {
        return [];
      }
      const extent = horizontal ? plot.height : plot.width;
      const pos = horizontal ? py : px;
      const index = Math.max(0, Math.min(count - 1, Math.floor(pos / (extent / count))));
      // The representative is the point keyboard navigation walks (first in along / cross order), not the bar nearest the
      // pointer, so an arrow key after a hover continues from the hovered category.
      return columnsFor(points).get(categories[index])?.resolved ?? [];
    },
    group: (points, { point }) => group(points, point),
    navigation(points) {
      const seen = new Map();
      for (const p of points.toSorted((a, b) => along(a) - along(b) || crossOf(a) - crossOf(b))) {
        const key = categoryOf(p);
        if (!seen.has(key)) {
          seen.set(key, p);
        }
      }
      return [...seen.values()];
    },
  };
}
