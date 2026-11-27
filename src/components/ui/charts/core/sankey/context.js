// bklit's `useSankey()` context over the native chart, from plain inputs: hover lives in a focus store the chart writes (only the context's
// subscriber reads it), the measured size, the ready gate's flag and the entrance epoch. The layout is bklit's own d3-sankey run
// (sankey-chart.tsx:151-168), as the native mark places columns in scene space. The builder holds each field's identity the way React's
// memoised hooks did, so a field keeps its object until its inputs change (user effects key on them). The controller builds it when its
// `context` is read (controller.ts).
import { sankey, sankeyCenter } from "d3-sankey";
import { memoCell } from "../memo";
import { writable } from "../store";
import { bumpPath } from "./bump";

const sameFocus = (left, right) => {
  if (left === null || right === null) { return left === right; }
  return left.kind === right.kind && left.index === right.index;
};

export function createSankeyFocusStore() {
  const store = writable(null);
  return {
    get: store.get,
    subscribe: store.subscribe,
    set: (next) => {
      if (!sameFocus(next, store.get())) { store.set(next); }
    },
  };
}

// d3-sankey's sankeyLinkHorizontal (source.x1,y0 to target.x0,y1), without its d3-shape and d3-path imports.
const createPath = link => {
  const { source, target } = link;
  return bumpPath([[source.x1 ?? Number.NaN, link.y0 ?? Number.NaN], [target.x0 ?? Number.NaN, link.y1 ?? Number.NaN]]);
};

const hoveredNodeOf = (controlled, focus) => {
  if (controlled !== undefined) { return controlled; }
  return focus?.kind === "node" ? focus.index : null;
};

const tooltipDataOf = (focus, graph) => {
  if (!focus) {
    return null;
  }
  if (focus.kind === "node") {
    const node = graph.nodes.at(focus.index);
    return node === undefined ? null : { type: "node", nodeIndex: focus.index, x: ((node.x0 ?? 0) + (node.x1 ?? 0)) / 2, y: ((node.y0 ?? 0) + (node.y1 ?? 0)) / 2, data: node };
  }
  const link = graph.links.at(focus.index);
  if (link === undefined) { return null; }
  // SAFETY: after d3-sankey's layout every link's source and target are the node rows (the input indices are replaced).
  const { source, target } = link;
  return { type: "link", linkIndex: focus.index, x: ((source.x1 ?? 0) + (target.x0 ?? 0)) / 2, y: ((link.y0 ?? 0) + (link.y1 ?? 0)) / 2, data: link };
};

/** One builder per chart, fed on every read of its context. */
export function createSankeyContext() {
  const graphCell = memoCell();
  const tooltipCell = memoCell();
  const setterCell = memoCell();
  const valueCell = memoCell();
  return (input) => {
    const { data, size, margin, nodeWidth, nodePadding, animationDuration, enterTransition, hoveredNodeIndex: controlledNode, focus, focusNode, focusLink, containerRef, isLoaded, revealEpoch } = input;
    const innerWidth = size.width - margin.left - margin.right;
    const innerHeight = size.height - margin.top - margin.bottom;
    const graph = graphCell(
      [data, nodeWidth, nodePadding, innerWidth, innerHeight],
      () =>
        sankey()
          .nodeWidth(nodeWidth)
          .nodePadding(nodePadding)
          .nodeAlign(sankeyCenter)
          .extent([[0, 0], [innerWidth, innerHeight]])({ nodes: data.nodes.map((node) => ({ ...node })), links: data.links.map((link) => ({ ...link })) }),
    );
    const tooltipData = tooltipCell([focus, graph], () => tooltipDataOf(focus, graph));
    const setTooltipData = setterCell([focusNode, focusLink], () => (next) => {
      const value = typeof next === "function" ? next(null) : next;
      if (value === null) {
        focusNode(null);
        return;
      }
      if (value.type === "node" && value.nodeIndex !== undefined) {
        focusNode(value.nodeIndex);
        return;
      }
      if (value.linkIndex !== undefined) {
        focusLink(value.linkIndex);
      }
    });
    return valueCell(
      [graph, size.width, size.height, innerWidth, innerHeight, margin, controlledNode, focus, focusNode, focusLink, tooltipData, setTooltipData, containerRef, isLoaded, animationDuration, enterTransition, revealEpoch],
      () => ({
        graph,
        nodes: graph.nodes,
        links: graph.links,
        width: size.width,
        height: size.height,
        innerWidth,
        innerHeight,
        margin,
        hoveredNodeIndex: hoveredNodeOf(controlledNode, focus),
        hoveredLinkIndex: focus?.kind === "link" ? focus.index : null,
        setHoveredNodeIndex: focusNode,
        setHoveredLinkIndex: focusLink,
        tooltipData,
        setTooltipData,
        containerRef,
        isLoaded,
        animationDuration,
        enterTransition,
        revealEpoch,
        mousePos: null,
        createPath,
      }),
    );
  };
}
