// The user's choropleth pattern defs, their ids scoped per chart instance (the projection and fills: core/choropleth/projection.ts).
import { Children, cloneElement, isValidElement } from "react";
import { isNumber, isString } from "../core/guards";

const scopePatterns = (node, prefix) => Children.map(node, (child) => {
  if (!isValidElement(child)) {
    return isString(child) || isNumber(child) ? child : null;
  }
  const next = isString(child.props.id) ? { id: prefix + child.props.id } : {};
  // oxlint-disable-next-line react/no-clone-element -- caller-owned pattern elements need their ids scoped per chart instance
  return child.props.children === undefined ? cloneElement(child, next) : cloneElement(child, next, scopePatterns(child.props.children, prefix));
});

export { scopePatterns };
