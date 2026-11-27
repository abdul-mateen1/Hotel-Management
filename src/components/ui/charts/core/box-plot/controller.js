import { createDistributionController } from "../distribution/controller";
import { boxPlotPass } from "./pass";

const BOX_PLOT = { chart: "box-plot", ariaLabel: "Box plot", pass: boxPlotPass };

export const createBoxPlotController = (env, initial) => createDistributionController(env, initial, BOX_PLOT);
