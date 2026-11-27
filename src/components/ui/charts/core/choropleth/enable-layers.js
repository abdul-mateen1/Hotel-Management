// Called by the choropleth's layer carriers as the chart reads or registers them (each framework's): using one is what bundles its layer.
import { createBackdrop } from "./backdrop";
import { createDotGrid } from "./dots";
import { registerChoroplethBackdrop, registerChoroplethDots, registerChoroplethMarkers } from "./features";
import { createMarkers } from "./markers";

export const enableChoroplethDots = () => { registerChoroplethDots(createDotGrid); };
export const enableChoroplethMarkers = () => { registerChoroplethMarkers(createMarkers); };
export const enableChoroplethBackdrop = () => { registerChoroplethBackdrop(createBackdrop); };
