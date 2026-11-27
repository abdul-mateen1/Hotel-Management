// Sankey marks: native sankeyDiagram layout + link/rect/text sub-marks and per-mark entrance choreography.
// No hover state here: dimming is static scoped CSS (hover-css.ts), so a hover never rebuilds the definition.
import { link } from "@tanstack/charts/link";
import { textWidth } from "../text-width";
import { resumeEnter } from "../motion/resume-enter";
import { rect } from "@tanstack/charts/rect";
import { text } from "@tanstack/charts/text";
import { sankeyDiagram } from "@tanstack/charts/network/sankey";
import { BUMP_CURVE } from "./bump";

const SANKEY_LABEL_FILL = "var(--bkm-foreground)";
const NAME_FONT_SIZE = 13;
const VALUE_FONT_SIZE = 11;
const LABEL_OFFSET = 12;
const VALUE_LABEL_GAP = 16;
// 0.9, not bklit's 0.6: a value label over a flow keeps 4.5:1 against shadcn's default palette in light and dark (hover-css.ts's rest).
const VALUE_LABEL_OPACITY = 0.9;
// A horizontal flow has a zero-height bounding box, which an objectBoundingBox gradient cannot paint; give it a sub-pixel one.
const FLAT_LINK_RISE = 0.001;
// bklit anchors text on the alphabetic baseline with dy=0.35em; the package text mark centres on a
// middle baseline, leaving 0.0844em (Geist, measured) to add back.
const BASELINE_RESIDUAL_EM = 0.0844;
const ROTATE_CW = 90;
// bklit label enter delay: node stagger + nodeAnim(0.6) * 0.6 * 0.3 of the duration, value labels another 60ms.
const LABEL_NAME_START = 0.108;
const VALUE_AFTER_MS = 60;

const flowGradientId = index => `sankey-flow-${index}`;

const mix = (color, percent) => `color-mix(in srgb, ${color} ${Math.round(percent * 100)}%, transparent)`;

// Gradients live on the chart definition (objectBoundingBox 0..1); `reversed` puts the source colour at the right end when the
// area between the side margins is narrower than a node (columns run right to left, as in bklit's userSpace gradient).
const buildSankeyGradients = (data, nodeColor, reversed) => data.links.map((linkDatum, index) => ({
  id: flowGradientId(index),
  stops: [
    { color: nodeColor(reversed ? linkDatum.target : linkDatum.source), offset: 0 },
    { color: nodeColor(reversed ? linkDatum.source : linkDatum.target), offset: 1 },
  ],
  x1: 0,
  x2: 1,
  y1: 0,
  y2: 0,
}));

const enterMotion = (enter, timing, clock) => {
  const { durationMs, transition } = enter;
  const resolved = transition;
  return context => {
    clock.at ??= performance.now();
    const delay = durationMs * timing.start + (context.datumIndex / Math.max(1, context.datumCount)) * durationMs * timing.spread;
    // A render forced mid-entrance (web-font swap) arrives as an update: resume the schedule rather than restarting it.
    if (context.phase === "update" && resolved.type === "tween" && resolved.duration !== undefined && typeof resolved.easing === "function") {
      const resumed = resumeEnter({ delay, duration: resolved.duration, easing: resolved.easing }, clock.at);
      if (resumed !== false) {
        return resumed;
      }
    }
    return { delay, transition: resolved };
  };
};

const intFmt = /* @__PURE__ */ new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** bklit's node value label: the value as an integer, then " sessions". */
const formatSessions = value => `${intFmt.format(value)} sessions`;

// Divergence from bklit, which sums a node's outflow when its `category` is "source" and its inflow otherwise: a source node without a
// category (bklit's own docs examples) read "0 sessions". The total is the larger of the two, d3-sankey's node value, as the tooltip shows.
const nodeTotal = (key, links) => {
  let inflow = 0;
  let outflow = 0;
  for (const row of links) {
    if (row.targetKey === key) {inflow += row.data.value;}
    if (row.sourceKey === key) {outflow += row.data.value;}
  }
  return Math.max(inflow, outflow);
};

const placeLabels = (nodes, links, chart, config) => nodes.map((node) => {
  const { formatNodeValue, labelOrientation: orientation, showValueLabels: showValue } = config;
  const nodeW = Math.max(0, node.x1 - node.x0);
  const centerY = node.y0 + (node.y1 - node.y0) / 2;
  const isLeft = node.x0 - chart.x < chart.width / 2;
  const edge = isLeft ? node.x0 - LABEL_OFFSET : node.x0 + nodeW + LABEL_OFFSET;
  const base = { key: node.key, name: node.data.name, value: formatNodeValue(nodeTotal(node.key, links)) };
  if (orientation === "vertical") {
    const half = VALUE_LABEL_GAP / 2;
    const signedHalf = isLeft ? half : -half;
    const shift = showValue ? signedHalf : 0;
    return {
      ...base,
      anchor: "middle",
      nameX: edge + shift,
      nameY: centerY,
      rotate: isLeft ? -ROTATE_CW : ROTATE_CW,
      valueX: edge + (isLeft ? -half : half),
      valueY: centerY,
    };
  }
  return {
    ...base,
    anchor: isLeft ? "end" : "start",
    nameX: edge,
    nameY: centerY,
    rotate: 0,
    valueX: edge,
    valueY: centerY + VALUE_LABEL_GAP,
  };
});

const baselineShift = (fontSize, rotate) => {
  const shift = fontSize * BASELINE_RESIDUAL_EM;
  if (rotate === -ROTATE_CW) {return { dx: shift, dy: 0 };}
  if (rotate === ROTATE_CW) {return { dx: -shift, dy: 0 };}
  return { dx: 0, dy: shift };
};

const LINE_BOX = 1.2;
const SSR_WIDTH_RATIO = 0.55;

const leftEdge = (anchor, x, length) => {
  if (anchor === "end") { return x - length; }
  return anchor === "middle" ? x - length / 2 : x;
};

const labelHitBoxes = (label, showValue, family) => {
  const one = (content, fontSize, fontWeight, x, y) => {
    const length = textWidth(content, fontSize, fontWeight, family, SSR_WIDTH_RATIO);
    const thick = fontSize * LINE_BOX;
    if (label.rotate !== 0) {return { x0: x - thick / 2, x1: x + thick / 2, y0: y - length / 2, y1: y + length / 2 };}
    const left = leftEdge(label.anchor, x, length);
    return { x0: left, x1: left + length, y0: y - thick / 2, y1: y + thick / 2 };
  };
  const boxes = [one(label.name, NAME_FONT_SIZE, 500, label.nameX, label.nameY)];
  if (showValue) {boxes.push(one(label.value, VALUE_FONT_SIZE, 400, label.valueX, label.valueY));}
  return boxes;
};

const layoutColumns = (nodes, links, chart, config) => {
  const area = { width: chart.width - config.sideMargin.left - config.sideMargin.right, x: chart.x + config.sideMargin.left };
  let lastLayer = 0;
  for (const node of nodes) { lastLayer = Math.max(lastLayer, node.layer); }
  const step = lastLayer > 0 ? (area.width - config.nodeWidth) / lastLayer : 0;
  const placed = nodes.map((node) => ({ ...node, x0: area.x + node.layer * step, x1: area.x + node.layer * step + config.nodeWidth }));
  const byKey = new Map(placed.map((node) => [node.key, node]));
  const joined = links.map((row) => ({ ...row, x1: byKey.get(row.sourceKey)?.x1 ?? row.x1, x2: byKey.get(row.targetKey)?.x0 ?? row.x2 }));
  return { area, links: joined, nodes: placed };
};

// ---------------------------------------------------------------- the mark
const createSankeyMark = config => {
  // One clock per definition build: the `marks` callback re-runs on every render, the entrance must outlive it.
  const clock = { at: null };
  return sankeyDiagram({
    align: "center",
    id: "sankey",
    links: config.data.links,
    marks: ({ chart: bounds, nodes: laidNodes, links: laidLinks }) => {
      // SAFETY: sankeyDiagram's laid-out rows carry key/layer/x0..y2/width/data exactly as NodeLayoutRow and SankeyInputLinkRow declare (package row types are looser).
      const columns = layoutColumns(laidNodes, laidLinks, bounds, config);
      const chart = columns.area;
      const fullNodes = columns.nodes;
      const fullLinks = columns.links;
      const labels = config.showLabels ? placeLabels(fullNodes, fullLinks, chart, config) : [];
      // One computed-style read per layout (not per label): it is a style flush right after the resize invalidated it.
      const family = typeof document === "undefined" || labels.length === 0 ? "sans-serif" : getComputedStyle(document.body).fontFamily;
      const hitBoxesOf = new Map(labels.map((label) => [label.key, labelHitBoxes(label, config.showValueLabels, family)]));
      const nodeRows = fullNodes.map((row) => ({ ...row, labelBoxes: hitBoxesOf.get(row.key) ?? [], radius: config.lineCap }));
      const linkRows = [];
      for (const row of fullLinks) {
        linkRows.push(Math.abs(row.y1 - row.y2) < FLAT_LINK_RISE ? { ...row, y2: row.y1 + FLAT_LINK_RISE } : row);
      }
      const flow = link(linkRows, {
          curve: BUMP_CURVE,
          id: "flow",
          lineCap: "butt",
          // Drawn in by a static clip reveal (sankey.css), not a geometry tween.
          motion: false,
          stroke: (row, {
            index
          }) => {
            const sourceColor = config.nodeColor(row.sourceKey);
            return config.linkStroke(row, sourceColor, config.useGradient ? flowGradientId(index) : null);
          },
          strokeOpacity: config.strokeOpacity,
          strokeWidth: (row) => Math.max(1, row.width),
          x1: "x1",
          x2: "x2",
          y1: "y1",
          y2: "y2",
        });

      // One rect mark per node: rect `fill` is a constant, and a per-node color needs a per-node mark.
      const nodeMarks = nodeRows.map((row, nodeIndex) => rect([row], {
        fill: config.nodeColor(row.key),
        id: `sankey-node-${nodeIndex}`,
        inset: 0,
        key: "key",
        // The node grow and fade are CSS (sankey.css): the scene is laid out at full height on the first build.
        motion: false,
        radius: config.lineCap,
        x1: "x0",
        x2: "x1",
        y1: "y0",
        y2: "y1",
      }));
      if (!config.showLabels) {return [flow, ...nodeMarks];}

      const nameMark = text(labels, {
        anchor: (row) => row.anchor,
        dx: (row) => baselineShift(NAME_FONT_SIZE, row.rotate).dx,
        dy: (row) => baselineShift(NAME_FONT_SIZE, row.rotate).dy,
        fill: SANKEY_LABEL_FILL,
        fontSize: NAME_FONT_SIZE,
        fontWeight: 500,
        id: "nlabel",
        key: "key",
        motion: enterMotion(config.enter, { spread: 0.24, start: LABEL_NAME_START }, clock),
        rotate: (row) => row.rotate,
        text: "name",
        x: "nameX",
        y: "nameY",
      });
      if (!config.showValueLabels) {return [flow, ...nodeMarks, nameMark];}
      const valueMark = text(labels, {
        anchor: (row) => row.anchor,
        dx: (row) => baselineShift(VALUE_FONT_SIZE, row.rotate).dx,
        dy: (row) => baselineShift(VALUE_FONT_SIZE, row.rotate).dy,
        fill: mix(SANKEY_LABEL_FILL, VALUE_LABEL_OPACITY),
        fontSize: VALUE_FONT_SIZE,
        id: "vlabel",
        key: "key",
        motion: enterMotion(config.enter, { spread: 0.24, start: LABEL_NAME_START + VALUE_AFTER_MS / config.enter.durationMs }, clock),
        rotate: (row) => row.rotate,
        text: "value",
        x: "valueX",
        y: "valueY",
      });
      return [flow, ...nodeMarks, nameMark, valueMark];
    },
    nodeKey: (_node, { index }) => index,
    nodePadding: config.nodePadding,
    // Layout only: columns and node widths are placed by layoutColumns.
    nodeWidth: 1,
    nodes: config.data.nodes,
    source: (row) => row.source,
    target: (row) => row.target,
    value: (row) => row.value,
  });
};

export { buildSankeyGradients, createSankeyMark, formatSessions, intFmt };
