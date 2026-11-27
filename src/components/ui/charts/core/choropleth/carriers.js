// The choropleth's carrier roles and the configuration a chart reads from them: the last carrier of each role wins (React:
// react/choropleth/carriers.ts reads its direct children into the table; the rest of them render as overlays).
import { propsFor } from "../carriers/table";

export const CHOROPLETH_ROLES = {
  background: "choroplethBackground",
  dotGrid: "choroplethDotGrid",
  feature: "choroplethFeature",
  graticule: "choroplethGraticule",
  marker: "choroplethMarker",
  tooltip: "choroplethTooltip"
};

const ROLE_NAMES = /* @__PURE__ */ new Set(/* @__PURE__ */ Object.values(CHOROPLETH_ROLES));

/** Whether `role` is one of the choropleth's carriers (anything else among its children is an overlay). */
export const isChoroplethRole = role => role !== undefined && ROLE_NAMES.has(role);

const NO_MARKERS = [];

/** The chart's configuration from its carrier table (each carrier's props object as given). */
export const choroplethConfigOf = table => {
  const markers = propsFor(table, CHOROPLETH_ROLES.marker);
  return {
    backgroundConfig: propsFor(table, CHOROPLETH_ROLES.background).at(-1),
    dotGridConfig: propsFor(table, CHOROPLETH_ROLES.dotGrid).at(-1),
    featureConfig: propsFor(table, CHOROPLETH_ROLES.feature).at(-1),
    graticuleConfig: propsFor(table, CHOROPLETH_ROLES.graticule).at(-1),
    markers: markers.length === 0 ? NO_MARKERS : markers,
    tooltipConfig: propsFor(table, CHOROPLETH_ROLES.tooltip).at(-1),
  };
};
