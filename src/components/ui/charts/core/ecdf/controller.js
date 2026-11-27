import { createDistributionController } from "../distribution/controller";
import { ecdfPass } from "./pass";

const ECDF = { chart: "ecdf", ariaLabel: "ECDF chart", pass: ecdfPass };

export const createEcdfController = (env, initial) => createDistributionController(env, initial, ECDF);
