// Called by the ChartBrush carrier as the chart reads or registers it (each framework's): using one is what bundles d3-brush; the cartesian
// definition reads the factory from brush-factory.ts.
import { brushX } from "@tanstack/charts/interaction/brush";
import { registerBrushX } from "./brush-factory";

export const enableBrush = () => {
  registerBrushX(brushX);
};
