import { createPlotController } from "../plot/controller";
import { lollipopFamily } from "./definition";

export const createLollipopController = (env, initial) => createPlotController(env, initial, lollipopFamily());
