import { rowOf } from "./data";
import { SANKEY_LINK_POINT_MARK_ID, SANKEY_NODE_POINT_MARK_ID } from "./focus";
import { createSankeyHoverWriter, sankeyHoverSets } from "./hover-css";

const isNodeMark = point => point?.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) === true;

/** The node or flow a focused point stands for, by index (a flow's index is its position in the data). */
const hoverFocusOf = (point, links) => {
  const row = rowOf(point ?? undefined);
  if (isNodeMark(point) && row.key !== undefined) { return { node: row.key }; }
  if (point?.markId === SANKEY_LINK_POINT_MARK_ID && row.data !== undefined) { return { link: links.indexOf(row.data) }; }
  return null;
};

const storeFocusOf = focus => {
  if (focus === null) { return null; }
  return "node" in focus ? { index: focus.node, kind: "node" } : { index: focus.link, kind: "link" };
};

export function createSankeyHover(
  {
    host,
    surface,
    focus
  }
) {
  const writer = createSankeyHoverWriter(host, surface);
  let interaction = null;
  let scene = null;
  let current = { data: { links: [], nodes: [] }, dim: { link: 0.1, node: 0.4, stroke: 0.5 }, hoveredNodeIndex: undefined, onNodeHoverChange: undefined };
  const focusPoint = point => {
    if (point !== undefined) { interaction?.setControlledFocus(point); }
  };
  const focusNode = index => {
    if (index === null) {
      interaction?.setControlledFocus(null);
      return;
    }
    focusPoint(scene?.points.find((candidate) => candidate.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) && rowOf(candidate).key === index));
  };
  const focusLink = index => {
    if (index === null) {
      interaction?.setControlledFocus(null);
      return;
    }
    const link = current.data.links.at(index);
    focusPoint(link === undefined ? undefined : scene?.points.find((candidate) => candidate.markId === SANKEY_LINK_POINT_MARK_ID && rowOf(candidate).data === link));
  };
  const applyControlled = () => {
    const target = current.hoveredNodeIndex;
    if (interaction !== null && target !== undefined) { focusNode(target); }
  };
  return {
    latest(input) {
      current = input;
    },
    interaction: () => interaction,
    onRender(context) {
      interaction = context.interaction;
      scene = context.scene;
      writer.refresh();
      applyControlled();
    },
    focusChange(point) {
      const { links } = current.data;
      const hovered = hoverFocusOf(point, links);
      writer.write(hovered === null ? null : sankeyHoverSets(links, hovered), current.dim);
      focus.set(storeFocusOf(hovered));
      current.onNodeHoverChange?.(isNodeMark(point) ? (rowOf(point ?? undefined).key ?? null) : null);
    },
    reset: writer.reset,
    detach: writer.detach,
    applyControlled,
    focusNode,
    focusLink,
  };
}
