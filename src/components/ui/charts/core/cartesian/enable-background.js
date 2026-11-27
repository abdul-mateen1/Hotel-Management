// Called by the Background carrier as the chart reads or registers it (each framework's): using one is what bundles the pattern rect,
// its mask CSS and the pattern presets.
import { backgroundResources } from "../markup/resources";
import { backgroundCss, backgroundMarks } from "./background";
import { registerBackground } from "./features";

export const enableBackground = () => {
  registerBackground({ marks: backgroundMarks, css: backgroundCss, resources: backgroundResources });
};
