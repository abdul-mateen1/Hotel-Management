export const createHoverStore = () => {
  const notify = () => {
    store.version += 1;
    for (const listener of store.listeners) {listener();}
  };
  const store = {
    hovered: null,
    listeners: new Set(),
    marker: null,
    set: (hovered, tooltip) => {
      // A feature hover replaces a marker's (bklit's marker enter clears the feature, its leave the marker).
      if (store.hovered === hovered && store.tooltip === tooltip && (hovered === null || store.marker === null)) {return;}
      store.hovered = hovered;
      store.tooltip = tooltip;
      if (hovered !== null) {store.marker = null;}
      notify();
    },
    setMarker: (marker) => {
      if (store.marker === marker) {return;}
      store.marker = marker;
      if (marker !== null) {
        store.hovered = null;
        store.tooltip = null;
      }
      notify();
    },
    subscribe: (listener) => {
      store.listeners.add(listener);
      return () => { store.listeners.delete(listener); };
    },
    tooltip: null,
    version: 0,
  };
  return store;
};

/** `setTooltipData` over the hover store: the updater is applied to the store's tooltip. */
export const tooltipSetter = store => // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a value-or-updater union, discriminated at its only boundary
next => { store.set(store.hovered, typeof next === "function" ? next(store.tooltip) : next); };
