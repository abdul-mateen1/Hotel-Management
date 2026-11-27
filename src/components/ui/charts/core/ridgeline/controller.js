import { createDistributionController } from "../distribution/controller";
import { ridgelinePass } from "./pass";

const RIDGELINE = { chart: "ridgeline", ariaLabel: "Ridgeline plot", pass: ridgelinePass };

export const createRidgelineController = (env, initial) => createDistributionController(env, initial, RIDGELINE);
