export const ZERO_SIZE = { width: 0, height: 0, innerWidth: 0, innerHeight: 0 };

export const plotSizeOf = (width, height, margin) => {
  const w = Math.round(width);
  const h = Math.round(height);
  return { width: w, height: h, innerWidth: Math.max(0, w - margin.left - margin.right), innerHeight: h - margin.top - margin.bottom };
};

export function createPlotStore() {
  let value = null;
  const listeners = new Set();
  return {
    get: () => value,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set: (next) => {
      value = next;
      for (const listener of listeners) { listener(); }
    },
  };
}
