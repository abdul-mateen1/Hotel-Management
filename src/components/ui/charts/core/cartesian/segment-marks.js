// Drag selection (SegmentBackground / SegmentLineFrom / SegmentLineTo): a full-extent band and two rules that sit still; the drag sync (core/hover/host-sync.ts `drag`)
// clips the band and translates the rules through `--bkm-hl0/1`, so a drag never touches the definition (`hoverStaticCss` holds the rules).
import { rect, ruleX } from "@tanstack/charts";
import { propsFor } from "../carriers/table";
import { pushDecorative } from "./build-state";
import { crosshairGradient } from "./date-pill";
import { erase } from "../erased-types";

export function readSegmentProps(table) {
  return {
    background: propsFor(table, "segmentBackground")[0],
    lines: [propsFor(table, "segmentLineFrom")[0], propsFor(table, "segmentLineTo")[0]],
  };
}

export const hasSegments = props => Boolean(props.background) || props.lines.some(Boolean);

function pushGradientRule(state, uid, line, i, segDomain, half, [lo, hi]) {
  // bklit fades the rule out over its top and bottom 10%. Zero-width rules cannot take a
  // bounding-box gradient, so the rule is a stroke-wide rect carrying an objectBoundingBox linear gradient.
  const color = line.stroke ?? "var(--chart-segment-line)";
  const id = `${uid}-segment-line-${i}`;
  state.gradients.push(crosshairGradient(id, color));
  pushDecorative(
    state.marks,
    rect([segDomain[0]], {
      x1: (d) => new Date(d.getTime() - half),
      x2: (d) => new Date(d.getTime() + half),
      y1: () => lo,
      y2: () => hi,
      id: `segment-edge-${i}`,
      key: () => `segment:edge:${i}`,
      fill: `url(#${id})`,
    }),
  );
}

/** Appends the Segment* band and rules over the x extent `segDomain` and the primary y domain. */
export function pushSegmentMarks(state, props, uid, segDomain, primaryDomain, plotWidth) {
  const [lo, hi] = primaryDomain;
  if (props.background) {
    pushDecorative(
      state.marks,
      rect([segDomain], {
        x1: (d) => d[0],
        x2: (d) => d[1],
        y1: () => lo,
        y2: () => hi,
        id: "segment-band",
        key: () => "segment:band",
        fill: props.background.fill ?? "var(--chart-segment-background)",
      }),
    );
  }
  const perPx = plotWidth > 0 ? (segDomain[1].getTime() - segDomain[0].getTime()) / plotWidth : 0;
  props.lines.forEach((line, i) => {
    if (!line) {
      return;
    }
    if (line.variant === "gradient" && perPx > 0) {
      pushGradientRule(state, uid, line, i, segDomain, ((line.strokeWidth ?? 1) / 2) * perPx, primaryDomain);
      return;
    }
    pushDecorative(
      state.marks,
      ruleX([segDomain[0]], erase({
        x: (d) => d,
        y1: () => lo,
        y2: () => hi,
        id: `segment-edge-${i}`,
        key: () => `segment:edge:${i}`,
        stroke: line.stroke ?? "var(--chart-segment-line)",
        strokeWidth: line.strokeWidth ?? 1,
        strokeDasharray: (line.variant ?? "dashed") === "dashed" ? "4 4" : undefined,
      })),
    );
  });
}
