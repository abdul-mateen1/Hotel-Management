import { createPlotController } from "../plot/controller";
import { dumbbellFamily } from "./definition";

export const createDumbbellController = (env, initial) => createPlotController(env, initial, dumbbellFamily());
