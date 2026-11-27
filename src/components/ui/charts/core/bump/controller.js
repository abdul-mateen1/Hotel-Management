import { createPlotController } from "../plot/controller";
import { bumpFamily } from "./definition";

export const createBumpController = (env, initial) => createPlotController(env, initial, bumpFamily());
