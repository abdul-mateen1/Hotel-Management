export const rowOf = point => (typeof point?.datum === "object" && point.datum !== null ? point.datum : {});

const valid = value => Number.isFinite(value) && value >= 0;

// sankeyDiagram throws on a non-finite or negative link value and on a graph with no positive link (bklit draws NaN geometry).
// A bad value becomes a zero-width flow; with no positive flow at all the chart is the empty state.
export const sanitizeSankeyData = data => {
  if (!data.links.some((link) => valid(link.value) && link.value > 0)) {return { links: [], nodes: [] };}
  return data.links.every((link) => valid(link.value))
    ? data
    : { links: data.links.map((link) => (valid(link.value) ? link : { ...link, value: 0 })), nodes: data.nodes };
};
