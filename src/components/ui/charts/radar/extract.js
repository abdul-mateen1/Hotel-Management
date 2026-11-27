// The radar's carrier table read from its React children (core/radar/model.ts `RADAR_ROLES`), fragments flattened, in JSX order.
import { Children, Fragment, isValidElement } from "react";
import { RadarArea } from "../core/radar/area";
import { RadarAxis } from "../core/radar/axis";
import { RadarGrid } from "../core/radar/grid";
import { RadarLabels } from "../core/radar/labels";
import { RADAR_ROLES } from "../core/radar/model";
import { DATA_TABLE_ROLE } from "../core/a11y/data-table";
import { ChartDataTable } from "../kit/data-table";

const ROLE_OF = /* @__PURE__ */ (() => new Map([
  [RadarGrid, RADAR_ROLES.grid],
  [RadarAxis, RADAR_ROLES.axis],
  [RadarLabels, RADAR_ROLES.labels],
  [RadarArea, RADAR_ROLES.area],
  [ChartDataTable, DATA_TABLE_ROLE],
]))();

export const extract = children => {
  const table = new Map();
  const visit = node => {
    for (const child of Children.toArray(node)) {
      if (isValidElement(child) && child.type === Fragment) {
        visit(child.props.children);
      } else if (isValidElement(child)) {
        const role = ROLE_OF.get(child.type);
        if (role !== undefined) { table.set(role, [...(table.get(role) ?? []), child.props]); }
      }
    }
  };
  visit(children);
  return table;
};
