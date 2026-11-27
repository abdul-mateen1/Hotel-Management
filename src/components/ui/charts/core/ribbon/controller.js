import { createPlotController } from "../plot/controller";
import { ribbonFamily } from "./definition";

export const createRibbonController = (env, initial) => createPlotController(env, initial, ribbonFamily());
