// What a SankeyChart derives from its props and config carriers on each pass (controller.ts; React: each render): the data
// sanitised for the layout, the resolved margin and entrance timing, the node colours, the definition (definition.ts), the tooltip body,
// the host's style (the entrance vars), the hover's opacities. Each value is memoised on the inputs it reads, so its
// identity holds while they do (as React's `useMemo` held it): a new definition is a redraw.
import { motion } from "@tanstack/charts/motion";
import { memoCell } from "../memo";
import { toCssEase } from "../motion/enter-transition";
import { parseAspectRatio } from "../theme";
import { sanitizeSankeyData } from "./data";
import { buildSankeyDefinition, sankeyNodeColor } from "./definition";
import { intFmt } from "./marks";
import { sankeyTooltipBody } from "./tooltip";

const DEFAULT_MARGIN = { bottom: 40, left: 180, right: 180, top: 40 };
const DEFAULT_ANIMATION_MS = 1100;
const DEFAULT_ASPECT_RATIO = "2 / 1";
const DEFAULT_NODE_WIDTH = 16;
const DEFAULT_NODE_PADDING = 24;
const DEFAULT_ARIA_LABEL = "Sankey chart";
const DEFAULT_VALUE_LABEL = "Sessions";
const formatInt = value => intFmt.format(value);

/** The renderer every sankey chart hosts: `initial: "always"` replays the entrance on hydrated (server-rendered) SVG too. */
export const SANKEY_RENDERER = /* @__PURE__ */ motion({ initial: "always" });

/** One chart's pass builder: `idPrefix` is its svg id prefix (link patterns), `host` its host element. */
export function createSankeyPass(idPrefix, host) {
  const dataCell = memoCell();
  const marginCell = memoCell();
  const nodeColorCell = memoCell();
  const definitionCell = memoCell();
  const dimCell = memoCell();
  const bodyCell = memoCell();
  const hostStyleCell = memoCell();
  return ({ props, carriers }) => {
    const { enterTransition, ariaDescription, animationDuration = DEFAULT_ANIMATION_MS, nodeWidth = DEFAULT_NODE_WIDTH, nodePadding = DEFAULT_NODE_PADDING } = props;
    const { link, node, tooltip } = carriers;
    const data = dataCell([props.data], () => sanitizeSankeyData(props.data));
    const formatValue = tooltip?.formatValue ?? formatInt;
    const valueLabel = tooltip?.valueLabel ?? DEFAULT_VALUE_LABEL;
    const nodeColor = nodeColorCell([data.nodes, link.getNodeColor, node], () => sankeyNodeColor(data.nodes, node, link));
    const margin = marginCell([props.margin], () => ({ ...DEFAULT_MARGIN, ...props.margin }));
    const useGradient = link.useGradient ?? true;
    // Entrance starts on the first draw, without bklit's ParentSize frames (sankey-chart.tsx:246), at the user's direction (no frame waits); the curve is unchanged.
    // The renderer measures its own container at mount, so the chart is drawn once, in the first commit.
    const definition = definitionCell(
      [animationDuration, data, enterTransition, link, margin, nodeColor, node, nodePadding, nodeWidth, tooltip, formatValue, valueLabel, useGradient],
      () => buildSankeyDefinition({ data, link, node, tooltip, margin, nodeWidth, nodePadding, animationDuration, enterTransition, idPrefix, nodeColor, formatValue, valueLabel, useGradient, host }),
    );
    const dim = dimCell(
      [link.fadedOpacity, link.strokeOpacity, node.fadedOpacity],
      () => ({ link: link.fadedOpacity ?? 0.1, node: node.fadedOpacity ?? 0.4, stroke: link.strokeOpacity ?? 0.5 }),
    );
    const renderTooltipBody = bodyCell([data, tooltip], () => sankeyTooltipBody(data, tooltip));
    // Entrance fades native motion cannot animate are the static rules in sankey.css, driven by these wrapper vars and sibling-index()
    // (stagger is Chromium-only, under `@supports`).
    const ease = toCssEase(enterTransition?.ease);
    const dur = Math.round(enterTransition?.duration === undefined ? animationDuration : enterTransition.duration * 1000);
    const nodeCount = Math.max(1, data.nodes.length);
    const hostStyle = hostStyleCell([dur, ease, nodeCount], () => {
      const entranceVars = { "--bkm-sankey-dur": `${dur}ms`, "--bkm-sankey-ease": ease, "--bkm-sankey-n": nodeCount };
      return { ...entranceVars, position: "relative", "user-select": "none", width: "100%" };
    });
    return {
      data,
      margin,
      animationDuration,
      enterTransition,
      nodeWidth,
      nodePadding,
      definition,
      renderTooltipBody,
      hostStyle,
      dim,
      entranceMs: dur,
      aspectRatio: parseAspectRatio(props.aspectRatio ?? DEFAULT_ASPECT_RATIO),
      ariaLabel: props.ariaLabel ?? DEFAULT_ARIA_LABEL,
      ariaDescription,
    };
  };
}
