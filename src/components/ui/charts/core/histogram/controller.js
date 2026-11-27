import { createDistributionController } from "../distribution/controller";
import { histogramPass } from "./pass";

const HISTOGRAM = { chart: "histogram", ariaLabel: "Histogram", pass: histogramPass };

export const createHistogramController = (env, initial) => createDistributionController(env, initial, HISTOGRAM);
