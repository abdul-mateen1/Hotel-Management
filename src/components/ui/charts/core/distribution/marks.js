// The distribution charts' marks: one custom TanStack mark per chart (createMark), which lays its items out on the resolved scales and
// emits keyed scene nodes in groups the owned stylesheet selects (css.ts: item, series and entrance classes; no `data-ts-key` parsing)
// and one interaction point per item (the focus, the tooltip and the keyboard read them). Data preparation stays TanStack's
// (binX, boxRows, normalize: each family's pass), the drawing is the kit's, so every family keeps bklit's look. While loading, the mark
// draws the family's skeleton instead (skeleton.ts) and no points.
import { createMark } from "@tanstack/charts";
import { erase } from "../erased-types";
import { skeletonNodes } from "./skeleton";

/**
 * On a status flip the shapes come and go at once (the CSS entrance and the controller's conceal animate them); updates still glide. The
 * renderer finds a shape's mark by its point's key or by a top-level key under the mark's id (`<id>:…`): a family keys its groups so.
 */
const FLIP_MOTION = (context) => (context.phase === "update" ? undefined : false);

/**
 * The chart's one mark: `channels` give the scales their domains (a value scale's extent, a band scale's categories), `layout` draws at the
 * resolved scales, `skeleton` while loading (`phase`). The plot box goes to `live` first (the focus keeps the pointer inside it).
 */
export function distributionMark(input) {
  const { id, live, layout, phase, skeleton } = input;
  return erase(
    createMark(() => ({
      id,
      channels: { x: { scale: "x", values: input.x }, y: { scale: "y", values: input.y } },
      render: ({
        chart,
        scales
      }) => {
        live.chart = chart;
        const x = scales.x;
        const y = scales.y;
        if (x === undefined || y === undefined) {
          return { nodes: [] };
        }
        if (phase.loading) {
          return { nodes: skeletonNodes(id, skeleton({ x, y, chart })), points: [] };
        }
        const drawn = layout({ x, y, chart });
        const points = drawn.points.map((p) => ({
          key: p.key,
          markId: id,
          group: null,
          groupLabel: p.label ?? "",
          datum: p.datum,
          datumIndex: p.index,
          xValue: p.xValue,
          yValue: p.yValue,
          x: p.x,
          y: p.y,
          color: p.color,
        }));
        return { nodes: drawn.nodes, points };
      },
    }), phase.flip ? FLIP_MOTION : undefined),
  );
}

/** A band scale's band for a category: its start and width (the resolved scale maps a category to its band's centre). */
export const bandOf = (scale, category) => {
  const width = scale.bandwidth;
  return { start: scale.map(category) - width / 2, width };
};

/** Rounds a pixel coordinate to a tenth (shorter markup, no visible change). */
export const px = value => Math.round(value * 10) / 10;

export const oriented = horizontal => ({
  rect: (c0, c1, v0, v1) => {
    const lo = Math.min(v0, v1);
    const size = Math.abs(v1 - v0);
    return horizontal ? { x: px(lo), y: px(c0), width: px(size), height: px(c1 - c0) } : { x: px(c0), y: px(lo), width: px(c1 - c0), height: px(size) };
  },

  along: (c, v0, v1) => (horizontal ? { x1: px(v0), y1: px(c), x2: px(v1), y2: px(c) } : { x1: px(c), y1: px(v0), x2: px(c), y2: px(v1) }),
  across: (c0, c1, v) => (horizontal ? { x1: px(v), y1: px(c0), x2: px(v), y2: px(c1) } : { x1: px(c0), y1: px(v), x2: px(c1), y2: px(v) }),
  at: (c, v) => (horizontal ? { x: v, y: c } : { x: c, y: v })
});
