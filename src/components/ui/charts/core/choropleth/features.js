const layers = {};

export const registerChoroplethDots = create => { layers.dots = create; };
export const registerChoroplethMarkers = create => { layers.markers = create; };
export const registerChoroplethBackdrop = create => { layers.backdrop = create; };

/** The registered layer's factory, or undefined (its carrier was never used). */
export const choroplethLayer = name => layers[name];
