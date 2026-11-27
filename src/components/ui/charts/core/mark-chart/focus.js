/** Even-odd containment in a polygon. */
const inPolygon = (points, x, y) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

/** Whether `hit` contains the scene point (x, y). */
export const hitContains = (hit, x, y) => {
  switch (hit.kind) {
    case "rect":
      return x >= hit.x0 && x <= hit.x1 && y >= hit.y0 && y <= hit.y1;
    case "circle":
      return (x - hit.cx) ** 2 + (y - hit.cy) ** 2 <= hit.r ** 2;
    case "band":
      return inPolygon(hit.points, x, y);
    case "rects":
      return hit.rects.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
    default:
      return false;
  }
};

/** The topmost item at (x, y), if any. */
export const itemAt = (points, x, y) => {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const datum = points[index];
    if (hitContains(datum.hit, x, y)) {
      return datum;
    }
  }
  return null;
};

export const MARK_FOCUS = {
  group: (_points, context) => [context.point],
  navigation: (points) => points,
  resolve: (points, { x, y }) => {
    for (let index = points.length - 1; index >= 0; index -= 1) {
      const point = points[index];
      if (hitContains(point.datum.hit, x, y)) {
        return [point];
      }
    }
    return [];
  },
};
