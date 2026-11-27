const FUNNEL_FOCUS_LAYER = 0;

const createFunnelFocus = horizontal => {
  const axis = point => (horizontal ? point.x : point.y);
  const outer = points => points.filter((point) => point.datum.layer === FUNNEL_FOCUS_LAYER);
  return {
    group: (_points, context) => [context.point],
    navigation: (points) => outer(points).filter((point, index, all) => all.findIndex((other) => other.datum.stage === point.datum.stage) === index),
    resolve: (points, { x, y }) => {
      const pointer = horizontal ? x : y;
      const spans = new Map();
      for (const point of outer(points)) {
        const span = spans.get(point.datum.stage);
        const position = axis(point);
        if (span) {
          span.lo = Math.min(span.lo, position);
          span.hi = Math.max(span.hi, position);
        } else {
          spans.set(point.datum.stage, { hi: position, lo: position, point });
        }
      }
      // bklit's hover target is the cell element itself, so the gap between two cells hovers nothing.
      for (const span of spans.values()) {
        if (pointer >= span.lo && pointer <= span.hi) {return [span.point];}
      }
      return [];
    },
  };
};

export { createFunnelFocus, FUNNEL_FOCUS_LAYER };
