// A CandlestickChart's description (core/a11y/describe.ts): one row per candle, its open, high, low and close; the summary reads the close
// first to last and the range's extremes.
import { propsFor } from "../carriers/table";
import { DATA_TABLE_ROLE } from "../a11y/data-table";
import { formatNumber, numberField, rangeText } from "../a11y/describe";
import { describeRowsChart } from "../a11y/rows";

export const candlestickA11y = (data, xDataKey, table, loading = false) => ({
  describe: () => {
    const out = describeRowsChart({
      kind: "Candlestick chart",
      unit: "candles",
      data,
      xKey: xDataKey,
      dates: true,
      loading,
      series: ["open", "high", "low", "close"].map((key) => ({ key })),
    });
    if (loading || data.length === 0) {
      return out;
    }
    const closes = data.map((row) => numberField(row, "close")).filter(v => v !== null);
    const lows = data.map((row) => numberField(row, "low") ?? Number.NaN);
    const highs = data.map((row) => numberField(row, "high") ?? Number.NaN);
    const range = rangeText([...lows, ...highs]);
    const first = out.rows[0]?.header ?? "";
    const last = out.rows.at(-1)?.header ?? "";
    const summary = `Candlestick chart, ${formatNumber(data.length)} candles from ${first} to ${last}, closing from ${formatNumber(closes[0] ?? 0)} to ${formatNumber(closes.at(-1) ?? 0)}, trading ${range}.`;
    return { ...out, summary };
  },

  dataTable: propsFor(table, DATA_TABLE_ROLE)[0]
});
