// Called by each overlay carrier (ChartMarkers, MarkerGroup, ProjectionLine, LineSeriesTerminalMarker, ReferenceArea) as the chart reads or
// registers it (core/carriers/roles.ts `CARRIER_ENABLE`): using one is what bundles the overlay builders and the ReferenceArea pattern defs.
import { referenceAreaResources } from "../markup/resources";
import { installMarkerSprings } from "../motion/marker-springs";
import { registerOverlays } from "./features";
import { buildOverlays, chartMarkerProps } from "./overlays";

export const enableOverlays = () => {
  registerOverlays({ build: buildOverlays, markerLists: (table) => chartMarkerProps(table).map((m) => m.items), installSprings: installMarkerSprings, resources: referenceAreaResources });
};
