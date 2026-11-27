import { createDistributionController } from "../distribution/controller";
import { violinPass } from "./pass";

const VIOLIN = { chart: "violin", ariaLabel: "Violin plot", pass: violinPass };

export const createViolinController = (env, initial) => createDistributionController(env, initial, VIOLIN);
