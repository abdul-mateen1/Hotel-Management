// The carriers a chart compiles, as one stabilised table (`table()`): the previous table while the carriers are structurally unchanged, its
// callbacks trampolines to the latest props. React reads its direct carriers from the element tree (`setStatic`, react/kit/stable-children.tsx)
// and the ones nested in user components (`<MyLine/>` returning `<Line/>`) register when rendered (`set` / `remove`); the ports register every
// carrier (`register`), ordered by where its anchor sits in the DOM (docs/plans/bklit-charts-ports.md, "Carriers").
import { carrierEqual, isPlain, trampolined } from "../carrier-props";
import { writable } from "../store";
import { declarationOf, declareAt, keepDeclarationIndex } from "./table";

const NONE = [];
const EMPTY_TABLE = /* @__PURE__ */ new Map();
/** Node.DOCUMENT_POSITION_FOLLOWING (no DOM global in the core). */
const FOLLOWING = 4;

const connectedAnchor = entry => {
  const node = entry.anchor?.() ?? null;
  return node?.isConnected === true ? node : null;
};

/** Registration order, then the entries whose anchor is in the DOM re-ordered among their own places by document position, so a carrier
 * toggled back on keeps its declared place and one not yet connected keeps its registration slot. */
const portOrder = entries => {
  const bySeq = [...entries].toSorted((a, b) => a.seq - b.seq);
  const placed = bySeq.filter((entry) => connectedAnchor(entry) !== null);
  // SAFETY: `placed` holds only entries whose anchor is connected (filtered above).
  const byDom = placed.toSorted((a, b) => ((connectedAnchor(a)).compareDocumentPosition(connectedAnchor(b)) & FOLLOWING ? -1 : 1));
  let next = 0;
  return bySeq.map((entry) => {
    if (connectedAnchor(entry) === null) {
      return entry;
    }
    const at = byDom[next];
    next += 1;
    return at;
  });
};

export const createCarrierRegistry = () => {
  const entries = new Map();
  const listeners = new Set();
  let sequence = 0;
  let cached = NONE;
  let isSettled = false;
  const ports = new Map();
  const version = writable(0);
  let portSequence = 0;
  let staticTable = EMPTY_TABLE;
  let source = null;
  let stable = null;
  const latest = { current: null };
  const bump = () => { version.set(version.get() + 1); };
  const changed = () => {
    cached = [...entries.values()]
      .toSorted((a, b) => a.slot - b.slot || a.seq - b.seq)
      .map((entry) => ({ role: entry.role, position: entry.slot + entry.seq / (entry.seq + 1), props: entry.props }));
    listeners.forEach((listener) => { listener(); });
  };
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot: () => cached,
    settled: () => isSettled,
    settle: () => {
      if (!isSettled) {
        isSettled = true;
        listeners.forEach((listener) => { listener(); });
      }
    },
    set: (id, role, slot, props) => {
      const entry = entries.get(id);
      if (entry !== undefined) {
        // Inline callbacks change identity every render: the trampolines read the latest, and only a structural change notifies.
        entry.latest = props;
        if (entry.role === role && entry.slot === slot && carrierEqual(entry.raw, props)) {
          return;
        }
      }
      const next = entry ?? { role, slot, seq: sequence, raw: props, latest: props, props };
      if (entry === undefined) {
        sequence += 1;
        entries.set(id, next);
      }
      next.role = role;
      next.slot = slot;
      next.raw = props;
      // SAFETY: trampolining a record of props yields a record of the same shape.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
      next.props = trampolined(props, [], () => next.latest);
      changed();
    },
    remove: (id) => {
      if (entries.delete(id)) {
        changed();
      }
    },
    register(role, props, anchor) {
      const seq = portSequence;
      portSequence += 1;
      const entry = { role, seq, anchor, raw: props, latest: props, props };
      // SAFETY: trampolining a record of props yields a record of the same shape.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
      entry.props = trampolined(props, [], () => entry.latest);
      ports.set(seq, entry);
      bump();
      return {
        update(next) {
          entry.latest = next;
          if (!ports.has(seq) || carriersEqualFor(role, entry.raw, next)) {
            return;
          }
          entry.raw = next;
          // SAFETY: as in `register`.
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
          entry.props = trampolined(next, [], () => entry.latest);
          bump();
        },
        remove() {
          if (ports.delete(seq)) {
            bump();
          }
        },
      };
    },
    setStatic(table) {
      staticTable = table;
    },
    table() {
      const registered = portOrder(ports.values()).map((entry, position) => ({ role: entry.role, position, props: entry.props }));
      const next = withRegistered(withRegistered(staticTable, cached), registered);
      latest.current = next;
      if (stable === null || source === null || !tablesEqual(source, next)) {
        source = next;
        stable = stabilise(next, latest);
      }
      return stable;
    },
    version: { get: version.get, subscribe: version.subscribe },
  };
};

/** Props a role reads only at mount (bklit/visx `initialBrushPosition`): the brush strip echoes every preview back into `initialSelection`, which must not rebuild its definition. */
const MOUNT_ONLY_PROPS = /* @__PURE__ */ new Map([["brush", "initialSelection"]]);

const without = (props, skip) => Object.fromEntries(Object.entries(props).filter(([key]) => key !== skip));

const carriersEqualFor = (role, a, b) => {
  const skip = MOUNT_ONLY_PROPS.get(role);
  if (skip === undefined) {
    return carrierEqual(a, b);
  }
  return carrierEqual(without(a, skip), without(b, skip));
};

/** Same carriers, structurally, at the same declaration places: a carrier that moved among the other roles' (a port's `<Line>` shown
 * again between two `<Area>`s, at its anchor's place) is a new table, as the paint order follows the declarations. */
const tablesEqual = (a, b) => {
  if (a.size !== b.size) {
    return false;
  }
  for (const [role, list] of a) {
    const next = b.get(role);
    if (!next || next.length !== list.length || !list.every((props, i) => declarationOf(props) === declarationOf(next[i]) && carriersEqualFor(role, props, next[i]))) {
      return false;
    }
  }
  return true;
};

// The latest table a stabilised one stands for: plain values in a stabilised table are the ones it was made from.
const latestOf = /* @__PURE__ */ new WeakMap();

/** The table `table()` last read for this stabilised table, for the props a role reads at mount only (a brush's `initialSelection`, excluded from the identity). */
export const latestTable = table => latestOf.get(table)?.current ?? table;

/** A copy of `table` whose callbacks are trampolines reading the table in `latest`, so the copy can stand for later structurally equal tables. */
const stabilise = (table, latest) => {
  const out = new Map();
  latestOf.set(out, latest);
  for (const [role, list] of table) {
    out.set(
      role,
      list.map((props, i) =>
        keepDeclarationIndex(props, isPlain(props) ? Object.fromEntries(Object.entries(props).map(([key, item]) => [key, trampolined(item, [role, i, key], () => latest.current)])) : props),
      ),
    );
  }
  return out;
};

/** The static table plus the carriers registered from inside user components, each in JSX order. */
const withRegistered = (table, registered) => {
  if (registered.length === 0) {
    return table;
  }
  const out = new Map(table);
  for (const { role, position, props } of registered) {
    const merged = [...(out.get(role) ?? []), declareAt({ ...props }, position)];
    out.set(role, merged.toSorted((a, b) => declarationOf(a) - declarationOf(b)));
  }
  return out;
};

const warned = /* @__PURE__ */ new Set();

/** Bundlers replace `process.env.NODE_ENV` with a literal; unbundled in a browser `process` is undefined, which counts as development. */
export const isProduction = () => {
  try {
    return process.env.NODE_ENV === "production";
  } catch {
    return false;
  }
};

/** Dev-only console warning, once per message. */
export const warnOnce = message => {
  if (isProduction() || warned.has(message)) {
    return;
  }
  warned.add(message);
  console.warn(`[charts] ${message}`);
};
