// The focused row of a chart as a store (no definition rebuild or re-resolve on focus): only the leaf owning the public context and the custom
// children subscribes (React: react/kit/cartesian/focus-layer.tsx), so the chart itself never re-renders on hover.
import { writable } from "../store";

export function createFocusStore() {
  const store = writable(null);
  return {
    get: store.get,
    subscribe: store.subscribe,
    set: (next) => {
      const value = store.get();
      if (next && value && next.index === value.index) {
        return;
      }
      store.set(next);
    },
  };
}
