/** The table of a chart that takes no carriers (Gauge, FunnelChart). */
export const NO_CARRIERS = /* @__PURE__ */ new Map();

// Declaration position of each carrier's props: its element's top-level position (bklit paints children in JSX order).
const declarationIndex = /* @__PURE__ */ new WeakMap();

/** Registered carriers (rendered inside user components) merged into the static table at their declaration position. */
export const declareAt = (props, position) => {
  declarationIndex.set(props, position);
  return props;
};

export const declarationOf = props => declarationIndex.get(props) ?? Number.POSITIVE_INFINITY;

/** A derived copy of a carrier's props keeps its declaration position. */
export const keepDeclarationIndex = (from, to) => {
  const at = declarationIndex.get(from);
  if (at !== undefined) {declarationIndex.set(to, at);}
  return to;
};

/** True when `props` was declared before every carrier of `roles` (or no such carrier exists). */
export const declaredBefore = (table, props, roles) => {
  const at = declarationIndex.get(props) ?? Number.POSITIVE_INFINITY;
  return roles.every((role) => (table.get(role) ?? []).every((other) => at < (declarationIndex.get(other) ?? Number.POSITIVE_INFINITY)));
};

/** All props for one role, typed by the caller. */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- the caller names the role's prop shape
export const propsFor = (table, role) => (table.get(role) ?? []);
