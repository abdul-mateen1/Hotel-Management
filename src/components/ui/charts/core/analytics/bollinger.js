/**
 * New rows with Bollinger band keys: the rolling simple moving average over the last `period` rows ± `multiplier` × the population
 * standard deviation of the finite values in that window. A row whose window holds fewer than `minPeriods` finite values gets `null`
 * for all three keys, which a line draws as a gap. The input is left untouched. One pass with running sums (O(n), not bklit's O(n·period)).
 */
export function withBollingerBands(data, options) {
  const { dataKey, period = 20, multiplier = 2, upperKey = `${dataKey}Upper`, lowerKey = `${dataKey}Lower`, middleKey = `${dataKey}Sma`, minPeriods = period } = options;
  const windowSize = Math.max(1, Math.floor(period));
  const required = Math.min(windowSize, Math.max(1, Number.isFinite(minPeriods) ? Math.floor(minPeriods) : windowSize));
  // Sums of the values less the first finite one: the variance is shift-invariant, and small sums keep `sumSq / n - mean²` exact.
  const shift = data.map((row) => row[dataKey]).find(value => typeof value === "number" && Number.isFinite(value)) ?? 0;
  const valueAt = index => {
    const value = data[index]?.[dataKey];
    return typeof value === "number" && Number.isFinite(value) ? value - shift : undefined;
  };
  let count = 0;
  let sum = 0;
  let sumSq = 0;
  return data.map((row, index) => {
    const entering = valueAt(index);
    if (entering !== undefined) {
      count += 1;
      sum += entering;
      sumSq += entering * entering;
    }
    const leaving = index >= windowSize ? valueAt(index - windowSize) : undefined;
    if (leaving !== undefined) {
      count -= 1;
      sum -= leaving;
      sumSq -= leaving * leaving;
      if (count === 0) {
        sum = 0;
        sumSq = 0;
      }
    }
    let upper = null;
    let lower = null;
    let middle = null;
    if (count >= required && count > 0) {
      const mean = sum / count;
      // Population variance from the running sums; clamped, as rounding can leave it a hair under zero on a flat window.
      const spread = multiplier * Math.sqrt(Math.max(0, sumSq / count - mean * mean));
      middle = mean + shift;
      upper = middle + spread;
      lower = middle - spread;
    }
    // SAFETY: the row's own keys plus three number-or-null keys, which is the declared return type.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see SAFETY above
    return {
      ...row,
      [upperKey]: upper,
      [lowerKey]: lower,
      [middleKey]: middle
    };
  });
}
