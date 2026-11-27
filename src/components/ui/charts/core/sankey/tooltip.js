import { rowOf } from "./data";
import { SANKEY_LINK_POINT_MARK_ID, SANKEY_NODE_POINT_MARK_ID } from "./focus";

const endName = (end, key) => end?.data?.name ?? `Node ${key}`;

export const sankeyTooltipContent = (formatValue, valueLabel) => points => {
  const point = points.at(0);
  const row = rowOf(point);
  if (point?.markId === SANKEY_LINK_POINT_MARK_ID) {
    const title = `${endName(row.sourceNode, row.sourceKey)} → ${endName(row.targetNode, row.targetKey)}`;
    return { rows: [{ color: "var(--chart-foreground-muted)", label: "Flow", value: formatValue(row.data?.value ?? 0) }], title };
  }
  return {
    rows: [{ color: "var(--chart-line-primary)", label: valueLabel, value: formatValue(row.value ?? 0) }],
    title: row.data?.name ?? `Node ${point?.datumIndex ?? 0}`,
  };
};

// Custom tooltip bodies (nodeContent / linkContent) ride the native tooltip's body slot.
// Always a body renderer: the native body wrapper carries the shared bklit panel + spring enter (styles.css).
export const sankeyTooltipBody = (data, config) => (
  {
    points,
    defaultBody
  }
) => {
  const point = points.at(0);
  const row = rowOf(point);
  if (point?.markId === SANKEY_LINK_POINT_MARK_ID && config?.linkContent) {
    // SAFETY: a link point's datum is the sankey link row, a SankeyLinkDatum.
    const link = row.data;
    const index = row.data ? data.links.indexOf(link) : 0;
    return config.linkContent({ index, link: { ...link, index } });
  }
  if (point?.markId.startsWith(SANKEY_NODE_POINT_MARK_ID) === true && config?.nodeContent) {
    const index = row.key ?? 0;
    return config.nodeContent({ index, node: { ...data.nodes[index], index, name: data.nodes[index]?.name ?? "", value: row.value } });
  }
  return defaultBody;
};
