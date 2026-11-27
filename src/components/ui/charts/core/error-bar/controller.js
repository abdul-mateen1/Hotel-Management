import { createPlotController } from "../plot/controller";
import { errorBarFamily } from "./definition";

export const createErrorBarController = (env, initial) => createPlotController(env, initial, errorBarFamily());
