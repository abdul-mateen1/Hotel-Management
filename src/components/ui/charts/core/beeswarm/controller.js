import { createDistributionController } from "../distribution/controller";
import { beeswarmPass } from "./pass";

const BEESWARM = { chart: "beeswarm", ariaLabel: "Beeswarm chart", pass: beeswarmPass };

export const createBeeswarmController = (env, initial) => createDistributionController(env, initial, BEESWARM);
