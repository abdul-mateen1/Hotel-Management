// Called by the ChartZoom carrier as the chart reads or registers it (each framework's): using one is what bundles the zoom gestures; the
// cartesian controller reads them from zoom-factory.ts.
import { createZoomGestures, writeZoomPreview } from "./zoom";
import { registerZoom } from "./zoom-factory";

export const enableZoom = () => {
  registerZoom({ gestures: createZoomGestures, preview: writeZoomPreview });
};
