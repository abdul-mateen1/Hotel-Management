/** A store holding `initial`; `set` notifies only when the value changes (`Object.is`), each listener once, in subscription order. */
export function writable(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) {
        return;
      }
      value = next;
      for (const listener of [...listeners]) {
        listener();
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The read half of a store, for handing out without `set`. */
export const readonly = store => ({
  get: store.get,
  subscribe: store.subscribe
});

/**
 * A value built on first read and held until `invalidate()`, which drops it and notifies: for state costly to build that a reader may
 * never ask for (a chart's `useChart()` context).
 */
export function lazyStore(build) {
  let built = false;
  let value;
  const listeners = new Set();
  return {
    get() {
      if (!built) {
        value = build();
        built = true;
      }
      // SAFETY: `built` is set right after `value` is assigned from `build()`, so `value` holds a T here.
      return value;
    },
    invalidate() {
      built = false;
      value = undefined;
      for (const listener of [...listeners]) {
        listener();
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
