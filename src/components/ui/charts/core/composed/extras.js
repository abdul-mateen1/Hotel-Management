// The time-series marks a ComposedChart takes beside its lines, areas and SeriesBars (bklit composed-chart.tsx SERIES_REGISTRARS, #346): a
// `Candlestick` (OHLC from each row's open / high / low / close, on its own floating axis when it has a `yAxisId`) and `Scatter` points. Both are
// native marks on the chart's time x scale, sized from the plot inside TanStack's draw like the bars (bars.ts), entering with the bars' grow
// (candles from their centre, as bklit's scaleY; points from radius 0), dimmed by the row focus marks (hover.ts, static-css.ts).
import { dot, rect } from "@tanstack/charts";
import { propsFor } from "../carriers/table";
import { yScaleForAxis } from "../cartesian/build-state";
import { axisId } from "../cartesian/series";
import { decorative } from "@tanstack/charts/mark/decorative";
import { erase } from "../erased-types";
import { growMotionOf } from "./bars";
import { dateValue, numberValue, stringValue } from "./narrow";

const POSITIVE = "var(--chart-positive)";
const NEGATIVE = "var(--chart-negative)";
/** bklit's default candle fills are gradients defined by CandlestickChart; outside it they fall back to these solid colours (candlestick.tsx). */
const DEFAULT_FILLS = /* @__PURE__ */ new Set(["url(#candlestick-positive)", "url(#candlestick-negative)"]);
const WICK_WIDTH = 1.5;
/** bklit `defaultScatterColors`: a Scatter without `fill` or `stroke` takes the next of these. */
const SCATTER_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
];

/** The chart's first Candlestick child (bklit registers one OHLC series), with its defaults. */
export function candleSpecOf(table) {
  const p = propsFor(table, "candlestick").at(0);
  if (p === undefined) {
    return null;
  }
  const solid = (fill, fallback) => (fill === undefined || DEFAULT_FILLS.has(fill) ? fallback : fill);
  return {
    yAxisId: axisId(p.yAxisId),
    positiveFill: solid(p.positiveFill, POSITIVE),
    negativeFill: solid(p.negativeFill, NEGATIVE),
    widthRatio: Math.min(Math.max(p.widthRatio ?? 0.6, 0.05), 1),
    animate: p.animate !== false,
    fadedOpacity: p.fadedOpacity ?? 0.3,
    showHoverFade: p.showHoverFade !== false,
  };
}

/** The Scatter children in tree order, with their defaults; one without a dataKey draws nothing. */
export function scatterSpecsOf(table) {
  return propsFor(table, "scatter").flatMap((p, i) => {
    if (p.dataKey === "") {
      return [];
    }
    const fill = stringValue(p.fill) ?? stringValue(p.stroke) ?? SCATTER_COLORS[i % SCATTER_COLORS.length];
    const width = p.strokeWidth ?? 0;
    return [{
      dataKey: p.dataKey,
      label: p.label,
      yAxisId: axisId(p.yAxisId),
      fill,
      radius: p.radius ?? 5,
      ring: width > 0 ? { color: stringValue(p.stroke) ?? fill, width, gap: p.ringGap ?? 2 } : null,
      animate: p.animate !== false,
      fadeOnHover: p.fadeOnHover !== false,
      inactiveOpacity: p.inactiveOpacity ?? 0.3,
    }];
  });
}

const ohlc = row => {
  const open = numberValue(row.open);
  const high = numberValue(row.high);
  const low = numberValue(row.low);
  const close = numberValue(row.close);
  return open === undefined || high === undefined || low === undefined || close === undefined ? null : { open, high, low, close };
};

/** The candle and point values by axis, for the y domains (a candle's axis floats around its wicks: `floatingAxes`). */
export function extraValuesByAxis(data, candle, scatters) {
  const out = new Map();
  const push = (axis, v) => {
    const list = out.get(axis);
    if (list) {
      list.push(v);
    } else {
      out.set(axis, [v]);
    }
  };
  for (const row of data) {
    const c = candle ? ohlc(row) : null;
    if (candle && c) {
      push(candle.yAxisId, c.low);
      push(candle.yAxisId, c.high);
    }
    for (const s of scatters) {
      const v = numberValue(row[s.dataKey]);
      if (v !== undefined) {
        push(s.yAxisId, v);
      }
    }
  }
  return out;
}

/** The candles: a wick (1.5px, low..high) and a body (open..close, `widthRatio` of the slot) per row, keyed by row index. */
function candleMarks(
  {
    layout,
    candle
  },
  grow
) {
  const { data, xKey, innerWidth, innerHeight, xSpanMs, yDomains, entered } = layout;
  if (!candle || data.length === 0 || innerWidth <= 0 || innerHeight <= 0) {
    return [];
  }
  const domain = yDomains.get(candle.yAxisId) ?? [0, 100];
  const unitsPerPx = (domain[1] - domain[0]) / innerHeight;
  const msPerPx = xSpanMs / innerWidth;
  const slot = innerWidth / Math.max(1, data.length);
  const half = (Math.max(1, slot * candle.widthRatio) / 2) * msPerPx;
  const wickHalf = (WICK_WIDTH / 2) * msPerPx;
  const rows = data.flatMap((row, i) => {
    const c = ohlc(row);
    return c ? [{ i, row, t: dateValue(row[xKey]).getTime(), ...c }] : [];
  });
  const seeded = entered || !candle.animate;
  // bklit's body is `|close - open| || 1` px tall; before the grow, body and wick sit collapsed on their centres (bklit's scaleY from 0).
  const bodyLo = r => Math.min(r.open, r.close);
  const bodyHi = r => (r.open === r.close ? r.close + unitsPerPx : Math.max(r.open, r.close));
  const motion = candle.animate ? grow : false;
  const axis = yScaleForAxis(candle.yAxisId);
  // One wick and one body mark per direction: a native rect takes one fill.
  return ([
    ["pos", candle.positiveFill, r => r.close >= r.open],
    ["neg", candle.negativeFill, r => r.close < r.open]
  ]).flatMap(
    ([dir, fill, keep]) => {
      const own = rows.filter(keep);
      const at = index => own[index];
      const wick = rect(own.map((r) => r.row), {
        id: `candle:${dir}:wick`,
        x: (_d, {
          index
        }) => new Date(at(index).t),
        x1: (_d, {
          index
        }) => new Date(at(index).t - wickHalf),
        x2: (_d, {
          index
        }) => new Date(at(index).t + wickHalf),
        y1: (_d, {
          index
        }) => (seeded ? at(index).low : (at(index).low + at(index).high) / 2),
        y2: (_d, {
          index
        }) => (seeded ? at(index).high : (at(index).low + at(index).high) / 2 + 0.01 * unitsPerPx),
        key: (_d, {
          index
        }) => at(index).i,
        fill,
        inset: 0,
        motion,
        ...axis,
      });
      const body = rect(own.map((r) => r.row), {
        id: `candle:${dir}`,
        x: (_d, {
          index
        }) => new Date(at(index).t),
        x1: (_d, {
          index
        }) => new Date(at(index).t - half),
        x2: (_d, {
          index
        }) => new Date(at(index).t + half),
        y: (_d, {
          index
        }) => at(index).close,
        y1: (_d, {
          index
        }) => (seeded ? bodyLo(at(index)) : (bodyLo(at(index)) + bodyHi(at(index))) / 2),
        y2: (_d, {
          index
        }) => (seeded ? bodyHi(at(index)) : (bodyLo(at(index)) + bodyHi(at(index))) / 2 + 0.01 * unitsPerPx),
        z: () => "close",
        key: (_d, {
          index
        }) => at(index).i,
        fill,
        stroke: fill,
        strokeWidth: 1,
        radius: 1,
        inset: 0,
        motion,
        ...axis,
      });
      return [erase(decorative(wick)), erase(body)];
    },
  );
}

/** The points of each Scatter: a dot of `radius` per row (radius 0 before the grow), an optional offset ring, keyed by row index. */
function scatterMarks(
  {
    layout,
    scatters
  },
  grow
) {
  const { data, xKey, entered } = layout;
  return scatters.flatMap(s => {
    const rows = data.flatMap((row, i) => {
      const v = numberValue(row[s.dataKey]);
      return v === undefined ? [] : [{ i, row, t: dateValue(row[xKey]), v }];
    });
    const at = index => rows[index];
    const grown = entered || !s.animate;
    const motion = s.animate ? grow : false;
    const common = {
      x: (
        _d,
        {
          index
        }
      ) => at(index).t,
      y: (
        _d,
        {
          index
        }
      ) => at(index).v,
      key: (
        _d,
        {
          index
        }
      ) => at(index).i,
      motion,
      ...yScaleForAxis(s.yAxisId),
    };
    const points = dot(rows.map((r) => r.row), erase({ ...common, id: `scatter:${s.dataKey}`, z: () => s.dataKey, r: grown ? s.radius : 0, fill: s.fill }));
    if (s.ring === null) {
      return [erase(points)];
    }
    const ring = dot(rows.map((r) => r.row), erase({ ...common, id: `scatter:${s.dataKey}:ring`, r: grown ? s.radius + s.ring.gap + s.ring.width / 2 : 0, fill: "none", stroke: s.ring.color, strokeWidth: s.ring.width }));
    return [erase(decorative(ring)), erase(points)];
  });
}

/** Candles and points for one draw, entering with the bars' staggered grow. */
export function buildExtraMarks(input) {
  const { layout } = input;
  const stagger = layout.data.length > 1 ? (layout.animationDuration * 0.4) / layout.data.length : 0;
  const grow = growMotionOf(layout, stagger, { at: null });
  return [...candleMarks(input, grow), ...scatterMarks(input, grow)];
}

/** Hover dots: the candle's close (its direction's colour) and each scatter's value, on their axes (bklit registers both as tooltip series). */
export function buildExtraDots(
  {
    candle,
    scatters
  },
  dots
) {
  if (dots === false) {
    return [];
  }
  const out = [];
  if (candle) {
    const fillOf = row => {
      const c = ohlc(row);
      return c && c.close < c.open ? candle.negativeFill : candle.positiveFill;
    };
    out.push({
      yAxis: candle.yAxisId,
      valueOf: (row) => ohlc(row)?.close,
      glide: true,
      shapes: [{ r: dots.radius, fill: dots.color ?? candle.positiveFill, fillOf: dots.color === undefined ? fillOf : undefined, stroke: "var(--chart-background)", strokeWidth: dots.strokeWidth }],
    });
  }
  for (const s of scatters) {
    out.push({
      yAxis: s.yAxisId,
      valueOf: (row) => numberValue(row[s.dataKey]),
      glide: true,
      shapes: [{ r: dots.radius, fill: dots.color ?? s.fill, stroke: "var(--chart-background)", strokeWidth: dots.strokeWidth }],
    });
  }
  return out;
}
