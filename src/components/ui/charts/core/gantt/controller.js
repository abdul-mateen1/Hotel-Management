import { createPlotController } from "../plot/controller";
import { ganttFamily } from "./definition";

export const createGanttController = (env, initial) => createPlotController(env, initial, ganttFamily());
