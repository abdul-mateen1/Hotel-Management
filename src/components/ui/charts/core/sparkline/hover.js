const IDLE = { index: null, datum: null };

export function createSparklineHoverStore() {
  let state = IDLE;
  const listeners = new Set();
  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onHoverChange(index, datum) {
      if (index === state.index && datum === state.datum) {
        return;
      }
      state = { index, datum };
      for (const listener of listeners) {
        listener();
      }
    },
  };
}
