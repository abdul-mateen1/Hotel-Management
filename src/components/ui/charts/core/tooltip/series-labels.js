/** The `label` of each series that sets one, keyed by dataKey (the body's `labels`); the first series of a key that names it wins. */
export const seriesLabels = series => {
  const out = {};
  for (const s of series) {
    if (s.label !== undefined && out[s.dataKey] === undefined) {
      out[s.dataKey] = s.label;
    }
  }
  return out;
};
