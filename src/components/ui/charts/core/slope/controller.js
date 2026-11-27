import { createPlotController } from "../plot/controller";
import { slopeFamily } from "./definition";

export const createSlopeController = (env, initial) => createPlotController(env, initial, slopeFamily());
