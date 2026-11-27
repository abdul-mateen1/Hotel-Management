import { isFunction, isRecord, isString } from "../guards";
import { CHART_ROLE } from "../carriers/roles";

/** Role tag set by the choropleth carrier components. */
export const roleOf = type => {
  if (!(isFunction(type) || isRecord(type))) {
    return undefined;
  }
  const role = CHART_ROLE in type ? type[CHART_ROLE] : undefined;
  return isString(role) ? role : undefined;
};
