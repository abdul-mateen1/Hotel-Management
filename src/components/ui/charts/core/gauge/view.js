// What a Gauge adapter renders (core/gauge/controller.ts `view`): the root, the host and the surface box (the dial, dial.ts, draws inside the
// surface element), the reader's defs and the stat its label shows, as plain data. React: react/gauge.tsx.
//
//   arc:    root > host (size container) > [surface, child defs, centre (label.ts GAUGE_CENTER_STYLES) when `stat`]
//   linear: root > linearBox? > label layout (label.ts gaugeLabelBoxes) around host (the track) > [surface, child defs]
//
// The child defs are `GAUGE_CHILD_DEFS` with the reader's children in its slot (patterns their `url(#id)` fills paint with), rendered only
// when the gauge has children.
import { MARKUP_SLOT } from "../markup/node";
import { gaugeLabelBoxes } from "./label";

/** The hidden svg the reader's children (pattern tiles) render in, its `<defs>` holding them (the core's slot): after the surface. */
export const GAUGE_CHILD_DEFS = { attrs: { "aria-hidden": "true", focusable: "false", height: 0, width: 0 }, children: [{ attrs: {}, children: [MARKUP_SLOT], tag: "defs" }], style: { height: 0, overflow: "hidden", position: "absolute", width: 0 }, styleBefore: "width", tag: "svg" };

/** bklit's fluid linear gauge renders track and label inside a `linearHeight`-tall box through ParentSize, whose children are absolute (gauge.tsx:683-705).
 * A bare track fills that box exactly, so the box stays. Accepted divergence: a label does not fit it. visx's ParentSize clipped it (bklit's own docs
 * example showed only the number, no caption or track); since bklit #241 (chart-parent-size.tsx, no overflow hidden) the stack spills out of the box over
 * whatever follows. Here a labelled gauge lays out in flow instead, as a fixed `width` does in bklit. A fixed width has no box. */
export const linearBoxOf = (
  {
    width,
    labelled,
    clip,
    flow
  }
) => {
  if (width !== undefined) { return null; }
  return labelled ? { clipped: false, style: flow } : { clipped: true, style: clip };
};

/** The host's place in the tree: everything the markup above it branches on (the arc, a linear gauge's box, whether it is labelled and on which side). */
export const gaugeLayout = (linear, box, stat, placement, align) => {
  if (!linear) { return "arc"; }
  const boxKey = box === null ? "fixed" : (box.clipped ? "clip" : "flow");
  if (stat === null) { return `linear:${boxKey}`; }
  return `linear:${boxKey}:${gaugeLabelBoxes(placement, align).labelFirst ? "label-first" : "label-last"}`;
};
