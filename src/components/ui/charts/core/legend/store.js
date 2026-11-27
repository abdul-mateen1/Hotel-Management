/** The value outside a `ChartLegendHoverProvider`: nothing hovered, a no-op setter. */
export const NO_LEGEND_HOVER = {
  hoveredIndex: null,
  setHoveredIndex: () => {
    /* No-op outside ChartLegendHoverProvider */
  },
};

/** The value outside a `ProfitLossLegendHoverProvider`. */
export const NO_PROFIT_LOSS_HOVER = { hoveredIndex: null };

/** A `ChartLegendHoverProvider`'s value: the legend's `onHoverChange` is the setter. */
export const chartLegendHoverValue = (hoveredIndex, onHoverChange) => ({
  hoveredIndex,
  setHoveredIndex: onHoverChange
});

/** A `ProfitLossLegendHoverProvider`'s value. */
export const profitLossLegendHoverValue = hoveredIndex => ({
  hoveredIndex
});

// Nothing hovered.
const NO_HOVER = { legend: null, profitLoss: null };

/**
 * Both legend hovers as the one store a port's chart hands its controller (`ChartEnv.legendHover`, which the controller writes to the
 * host as React's LegendHostSync does): the value keeps its object while both indexes hold, and listeners hear only a change of either.
 */
export function legendHoverOf(legend, profitLoss) {
  let last = NO_HOVER;
  const get = () => {
    const next = legend.get().hoveredIndex;
    const sign = profitLoss.get().hoveredIndex;
    if (next !== last.legend || sign !== last.profitLoss) {
      last = { legend: next, profitLoss: sign };
    }
    return last;
  };
  return {
    get,
    subscribe(listener) {
      let seen = get();
      const changed = () => {
        const now = get();
        if (now !== seen) {
          seen = now;
          listener();
        }
      };
      const offs = [legend.subscribe(changed), profitLoss.subscribe(changed)];
      return () => {
        for (const off of offs) {
          off();
        }
      };
    },
  };
}
