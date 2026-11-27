// Like the kit's `readChildren`, but also descends into <BarDepthProvider>.
import { Children, Fragment, isValidElement } from "react";
import { readChildren } from "../kit/read-children";
import { CHART_ROLE } from "../core/carriers/roles";

export function readBarChildren(children) {
  const flat = [];
  const visit = node => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) {
        return;
      }
      if (child.type === Fragment) {
        visit(child.props.children);
        return;
      }
      flat.push(child);
      if ((child.type)[CHART_ROLE] === "barDepthProvider") {
        visit(child.props.children);
      }
    });
  };
  visit(children);
  return readChildren(flat);
}
