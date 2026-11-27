import { createPlotController } from "../plot/controller";
import { waterfallFamily } from "./definition";

export const createWaterfallController = (env, initial) => createPlotController(env, initial, waterfallFamily());
